<?php

namespace App\Http\Controllers\Gateway;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Warranties and service orders (/api/admin/warranties, /api/admin/services); requires orders:manage. */
class AfterSalesGatewayController extends GatewayController
{
    private const PAGE = ['page' => 'nullable|integer|min:1', 'q' => 'nullable|string|max:100'];

    public function warranties(Request $request): JsonResponse
    {
        return $this->handle($request, 'warranties', [
            'serial' => 'required|string|min:3|max:80',
            'productName' => 'required|string|min:2|max:255',
            'customerName' => 'required|string|min:2|max:255',
            'customerPhone' => 'nullable|string|max:20',
            'soldOn' => 'required|date_format:Y-m-d',
            'months' => 'required|integer|min:1|max:60',
            'notes' => 'nullable|string|max:500',
        ]);
    }

    public function services(Request $request): JsonResponse
    {
        return $this->handle($request, 'services', [
            'type' => 'required|in:INSTALLATION,MAINTENANCE,REPAIR',
            'customerName' => 'required|string|min:2|max:255',
            'customerPhone' => 'nullable|string|max:20',
            'address' => 'required|string|min:4|max:255',
            'technician' => 'nullable|string|max:120',
            'scheduledOn' => 'required|date_format:Y-m-d',
            'notes' => 'nullable|string|max:500',
        ]);
    }

    public function serviceStatus(string $id, Request $request): JsonResponse
    {
        if ($error = $this->requirePermission('orders:manage')) return $error;
        $data = $request->validate(['status' => 'required|in:PENDING,DONE,CANCELLED']);
        return $this->reply($this->api->authenticated('PATCH', "/api/admin/services/$id", $data));
    }

    private function handle(Request $request, string $path, array $rules): JsonResponse
    {
        if ($error = $this->requirePermission('orders:manage')) return $error;
        if ($request->isMethod('GET')) {
            $data = $request->validate(self::PAGE);
            return $this->reply($this->api->authenticated('GET', "/api/admin/$path".OrderGatewayController::query($data)));
        }
        return $this->reply($this->api->authenticated('POST', "/api/admin/$path", $request->validate($rules)));
    }
}
