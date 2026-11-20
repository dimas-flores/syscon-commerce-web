<?php

namespace App\Http\Controllers\Gateway;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

/**
 * Wholesale purchases, internal use, stock by destination, transfers and the movement log
 * (/api/admin/purchases, /api/admin/internal-uses, /api/admin/inventory/*); all require inventory:manage.
 */
class InventoryGatewayController extends GatewayController
{
    public function purchases(Request $request): JsonResponse
    {
        if ($error = $this->requirePermission('inventory:manage')) return $error;
        if ($request->isMethod('GET')) {
            $data = $request->validate(['page' => 'nullable|integer|min:1']);
            return $this->reply($this->api->authenticated('GET', '/api/admin/purchases'.OrderGatewayController::query($data)));
        }
        $data = $request->validate([
            'supplierName' => 'required|string|min:2|max:255',
            'documentRef' => 'nullable|string|max:60',
            'notes' => 'nullable|string|max:500',
            'items' => 'required|array|min:1|max:100',
            'items.*.productId' => 'required|uuid|distinct',
            'items.*.quantity' => 'required|integer|min:1|max:100000',
            'items.*.unitCost' => 'required|decimal:0,2|gt:0|max:999999999.99',
            'items.*.officeQuantity' => 'nullable|integer|min:0|lte:items.*.quantity',
        ]);
        return $this->stockChanged($this->api->authenticated('POST', '/api/admin/purchases', $data));
    }

    public function internalUses(Request $request): JsonResponse
    {
        if ($error = $this->requirePermission('inventory:manage')) return $error;
        if ($request->isMethod('GET')) {
            $data = $request->validate(['page' => 'nullable|integer|min:1']);
            return $this->reply($this->api->authenticated('GET', '/api/admin/internal-uses'.OrderGatewayController::query($data)));
        }
        $data = $request->validate([
            'productId' => 'required|uuid',
            'quantity' => 'required|integer|min:1|max:100000',
            'reason' => 'required|string|min:3|max:255',
        ]);
        return $this->stockChanged($this->api->authenticated('POST', '/api/admin/internal-uses', $data));
    }

    private const DESTINATIONS = 'SALE,INTERNAL_USE,WARRANTY,DEMO';

    /** Stock of each product in sale, internal use, warranty and demonstration. */
    public function stock(Request $request): JsonResponse
    {
        if ($error = $this->requirePermission('inventory:manage')) return $error;
        $data = $request->validate(['page' => 'nullable|integer|min:1', 'q' => 'nullable|string|max:100']);
        return $this->reply($this->api->authenticated('GET', '/api/admin/inventory/stock'.OrderGatewayController::query($data)));
    }

    /** Moves units between destinations; only what is in sale can be bought. */
    /** Bought, sold, invoiced, office and remaining units per product. */
    public function summary(Request $request): JsonResponse
    {
        if ($error = $this->requirePermission('inventory:manage')) return $error;
        $data = $request->validate(['q' => 'nullable|string|max:100', 'page' => 'nullable|integer|min:1', 'perPage' => 'nullable|integer|min:1|max:100']);
        return $this->reply($this->api->authenticated('GET', '/api/admin/inventory/summary'.OrderGatewayController::query($data)));
    }

    public function transfer(Request $request): JsonResponse
    {
        if ($error = $this->requirePermission('inventory:manage')) return $error;
        $data = $request->validate([
            'productId' => 'required|uuid',
            'from' => 'required|string|in:'.self::DESTINATIONS,
            'to' => 'required|string|in:'.self::DESTINATIONS.'|different:from',
            'quantity' => 'required|integer|min:1|max:100000',
            'reason' => 'required|string|min:3|max:255',
        ]);
        return $this->stockChanged($this->api->authenticated('POST', '/api/admin/inventory/transfers', $data));
    }

    public function movements(Request $request): JsonResponse
    {
        if ($error = $this->requirePermission('inventory:manage')) return $error;
        $data = $request->validate(['page' => 'nullable|integer|min:1', 'productId' => 'nullable|uuid', 'destination' => 'nullable|string|in:'.self::DESTINATIONS]);
        return $this->reply($this->api->authenticated('GET', '/api/admin/inventory/movements'.OrderGatewayController::query($data)));
    }

    /** Purchases, internal uses and transfers change the stock the store shows. */
    private function stockChanged(array $result): JsonResponse
    {
        if ($result['status'] < 300) Cache::forget('catalog.products');
        return $this->reply($result);
    }
}
