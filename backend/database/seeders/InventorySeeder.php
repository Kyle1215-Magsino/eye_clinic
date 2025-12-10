<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\InventoryTransaction;
use App\Models\Product;
use App\Models\User;
use Carbon\Carbon;

class InventorySeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::where('role', 'admin')->first();
        
        if (!$admin) {
            $this->command->error('No admin user found. Please run UserSeeder first.');
            return;
        }

        $products = Product::all();
        
        if ($products->isEmpty()) {
            $this->command->error('No products found. Please run ProductSeeder first.');
            return;
        }

        $this->command->info('Creating inventory transactions...');

        $referenceTypes = [
            'Purchase Order',
            'Sale',
            'Return',
            'Adjustment',
            'Damage',
            'Transfer',
            'Initial Stock',
        ];

        $notes = [
            'Initial stock entry',
            'Received from supplier',
            'Sold to customer',
            'Customer return - defective',
            'Stock adjustment - count discrepancy',
            'Damaged during inspection',
            'Transferred to main warehouse',
            'Restocked from storage',
            'Seasonal inventory adjustment',
            'Quality control check',
        ];

        // Create initial inbound transactions for all products (30 days ago)
        foreach ($products as $product) {
            InventoryTransaction::create([
                'product_id' => $product->id,
                'type' => 'inbound',
                'quantity' => rand(50, 200),
                'reference_type' => 'Initial Stock',
                'notes' => 'Initial inventory setup',
                'created_by' => $admin->id,
                'transaction_date' => Carbon::now()->subDays(30),
            ]);
        }

        // Create random transactions for the past 30 days
        foreach ($products->random(min(15, $products->count())) as $product) {
            $numTransactions = rand(5, 15);
            
            for ($i = 0; $i < $numTransactions; $i++) {
                $type = rand(0, 100) < 65 ? 'outbound' : 'inbound'; // 65% outbound, 35% inbound
                $quantity = $type === 'inbound' ? rand(10, 50) : rand(1, 10);
                $daysAgo = rand(0, 29);
                
                // Check if outbound would make stock negative
                if ($type === 'outbound' && $product->stock_quantity < $quantity) {
                    continue;
                }
                
                InventoryTransaction::create([
                    'product_id' => $product->id,
                    'type' => $type,
                    'quantity' => $quantity,
                    'reference_type' => $referenceTypes[array_rand($referenceTypes)],
                    'reference_id' => rand(1, 100),
                    'notes' => $notes[array_rand($notes)],
                    'created_by' => $admin->id,
                    'transaction_date' => Carbon::now()->subDays($daysAgo)->subHours(rand(0, 23)),
                ]);

                // Update product stock
                if ($type === 'inbound') {
                    $product->increment('stock_quantity', $quantity);
                } else {
                    $product->decrement('stock_quantity', $quantity);
                }
            }
        }

        // Create some recent transactions (last 7 days) with specific scenarios
        $recentProducts = $products->random(min(8, $products->count()));
        
        foreach ($recentProducts as $product) {
            // Large inbound delivery
            InventoryTransaction::create([
                'product_id' => $product->id,
                'type' => 'inbound',
                'quantity' => rand(30, 100),
                'reference_type' => 'Purchase Order',
                'reference_id' => rand(1000, 9999),
                'notes' => 'Bulk order received from supplier - PO#' . rand(1000, 9999),
                'created_by' => $admin->id,
                'transaction_date' => Carbon::now()->subDays(rand(1, 7)),
            ]);
            $product->increment('stock_quantity', rand(30, 100));

            // Multiple small outbound transactions
            for ($j = 0; $j < rand(2, 5); $j++) {
                $qty = rand(1, 5);
                if ($product->stock_quantity >= $qty) {
                    InventoryTransaction::create([
                        'product_id' => $product->id,
                        'type' => 'outbound',
                        'quantity' => $qty,
                        'reference_type' => 'Sale',
                        'reference_id' => rand(100, 999),
                        'notes' => 'Online order #' . rand(1000, 9999),
                        'created_by' => $admin->id,
                        'transaction_date' => Carbon::now()->subDays(rand(0, 6)),
                    ]);
                    $product->decrement('stock_quantity', $qty);
                }
            }
        }

        // Create today's transactions
        $todayProducts = $products->random(min(5, $products->count()));
        
        foreach ($todayProducts as $product) {
            $type = rand(0, 1) ? 'inbound' : 'outbound';
            $quantity = $type === 'inbound' ? rand(10, 30) : rand(1, 5);
            
            if ($type === 'outbound' && $product->stock_quantity < $quantity) {
                continue;
            }
            
            InventoryTransaction::create([
                'product_id' => $product->id,
                'type' => $type,
                'quantity' => $quantity,
                'reference_type' => $type === 'inbound' ? 'Purchase Order' : 'Sale',
                'reference_id' => rand(1000, 9999),
                'notes' => $type === 'inbound' 
                    ? 'Today\'s delivery - urgent restock' 
                    : 'Walk-in customer purchase',
                'created_by' => $admin->id,
                'transaction_date' => Carbon::now(),
            ]);

            if ($type === 'inbound') {
                $product->increment('stock_quantity', $quantity);
            } else {
                $product->decrement('stock_quantity', $quantity);
            }
        }

        $this->command->info('Inventory transactions created successfully!');
        $this->command->info('Total transactions: ' . InventoryTransaction::count());
    }
}
