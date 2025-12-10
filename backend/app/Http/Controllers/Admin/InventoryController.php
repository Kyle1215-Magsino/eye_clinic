<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\InventoryTransaction;
use App\Models\Product;
use Illuminate\Http\Request;

class InventoryController extends Controller
{
    public function index(Request $request)
    {
        $query = InventoryTransaction::with(['product', 'createdBy'])
            ->orderBy('transaction_date', 'desc');

        // Filter by archived status
        if ($request->has('status') && $request->status === 'archived') {
            $query->archived();
        } else {
            $query->active();
        }

        if ($request->has('type') && $request->type !== 'all') {
            $query->where('type', $request->type);
        }

        if ($request->has('product_id') && $request->product_id) {
            $query->where('product_id', $request->product_id);
        }

        if ($request->has('start_date') && $request->start_date) {
            $query->whereDate('transaction_date', '>=', $request->start_date);
        }

        if ($request->has('end_date') && $request->end_date) {
            $query->whereDate('transaction_date', '<=', $request->end_date);
        }

        $transactions = $query->paginate(50);

        return response()->json($transactions);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'product_id' => 'required|exists:products,id',
            'type' => 'required|in:inbound,outbound',
            'quantity' => 'required|integer|min:1',
            'reference_type' => 'nullable|string|max:100',
            'reference_id' => 'nullable|integer',
            'notes' => 'nullable|string',
            'transaction_date' => 'nullable|date',
        ]);

        $product = Product::findOrFail($validated['product_id']);

        // Check if outbound and sufficient stock
        if ($validated['type'] === 'outbound' && $product->stock_quantity < $validated['quantity']) {
            return response()->json([
                'message' => 'Insufficient stock. Available: ' . $product->stock_quantity,
            ], 400);
        }

        $validated['created_by'] = auth()->id();
        $validated['transaction_date'] = $validated['transaction_date'] ?? now();

        $transaction = InventoryTransaction::create($validated);

        // Update product stock
        if ($validated['type'] === 'inbound') {
            $product->increment('stock_quantity', $validated['quantity']);
        } else {
            $product->decrement('stock_quantity', $validated['quantity']);
        }

        return response()->json([
            'message' => 'Inventory transaction recorded successfully',
            'transaction' => $transaction->load(['product', 'createdBy']),
        ], 201);
    }

    public function show(InventoryTransaction $transaction)
    {
        return response()->json($transaction->load(['product', 'createdBy']));
    }

    public function getProductHistory($productId)
    {
        $transactions = InventoryTransaction::with('createdBy')
            ->where('product_id', $productId)
            ->orderBy('transaction_date', 'desc')
            ->get();

        return response()->json($transactions);
    }

    public function getStats(Request $request)
    {
        $startDate = $request->start_date ?? now()->startOfMonth();
        $endDate = $request->end_date ?? now()->endOfMonth();

        $inbound = InventoryTransaction::active()
            ->where('type', 'inbound')
            ->whereBetween('transaction_date', [$startDate, $endDate])
            ->sum('quantity');

        $outbound = InventoryTransaction::active()
            ->where('type', 'outbound')
            ->whereBetween('transaction_date', [$startDate, $endDate])
            ->sum('quantity');

        $lowStock = Product::where('is_active', true)
            ->where('stock_quantity', '<', 10)
            ->count();

        $totalProducts = Product::where('is_active', true)->count();

        $archivedCount = InventoryTransaction::archived()->count();

        return response()->json([
            'inbound_total' => $inbound,
            'outbound_total' => $outbound,
            'low_stock_count' => $lowStock,
            'total_products' => $totalProducts,
            'archived_count' => $archivedCount,
        ]);
    }

    public function archive(InventoryTransaction $transaction)
    {
        if ($transaction->archived_at) {
            return response()->json([
                'message' => 'Transaction is already archived',
            ], 400);
        }

        $transaction->update(['archived_at' => now()]);

        return response()->json([
            'message' => 'Transaction archived successfully',
        ]);
    }

    public function restore(InventoryTransaction $transaction)
    {
        if (!$transaction->archived_at) {
            return response()->json([
                'message' => 'Transaction is not archived',
            ], 400);
        }

        $transaction->update(['archived_at' => null]);

        return response()->json([
            'message' => 'Transaction restored successfully',
        ]);
    }

    public function destroy(InventoryTransaction $transaction)
    {
        // Reverse the stock change
        $product = $transaction->product;
        
        if ($transaction->type === 'inbound') {
            $product->decrement('stock_quantity', $transaction->quantity);
        } else {
            $product->increment('stock_quantity', $transaction->quantity);
        }

        $transaction->delete();

        return response()->json([
            'message' => 'Transaction deleted and stock adjusted',
        ]);
    }
}
