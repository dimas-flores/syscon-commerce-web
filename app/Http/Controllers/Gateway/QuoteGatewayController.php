<?php

namespace App\Http\Controllers\Gateway;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Staff quotes (/api/admin/quotes); requires sales:create. */
class QuoteGatewayController extends GatewayController
{
    public function quotes(Request $request): JsonResponse
    {
        if ($error = $this->requirePermission('sales:create')) return $error;
        if ($request->isMethod('GET')) {
            $data = $request->validate(['page' => 'nullable|integer|min:1']);
            return $this->reply($this->api->authenticated('GET', '/api/admin/quotes'.OrderGatewayController::query($data)));
        }
        $data = $request->validate([
            'customerName' => 'required|string|min:2|max:255',
            'customerDocument' => 'nullable|string|max:15',
            'customerPhone' => 'nullable|string|max:20',
            'validDays' => 'required|integer|min:1|max:90',
            'items' => 'required|array|min:1|max:100',
            'items.*.productId' => 'required|uuid|distinct',
            'items.*.quantity' => 'required|integer|min:1|max:100000',
        ]);
        return $this->reply($this->api->authenticated('POST', '/api/admin/quotes', $data));
    }

    public function show(string $id): JsonResponse
    {
        if ($error = $this->requirePermission('sales:create')) return $error;
        return $this->reply($this->api->authenticated('GET', "/api/admin/quotes/$id"));
    }

    public function pdf(string $id): Response
    {
        if ($error = $this->requirePermission('sales:create')) return $error;
        return $this->sendFile($this->api->download("/api/admin/quotes/$id/pdf"));
    }
}
