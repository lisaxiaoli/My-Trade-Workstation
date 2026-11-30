# FOB Price Calculator – Functional Requirements

## Objective
Build a FOB price calculator for China-based suppliers exporting products through a specified port of loading.

The calculator must calculate:
- Factory price in USD per piece
- FOB Local Charge in USD per piece
- FOB Price in USD per piece
- Carton quantity and total shipment CBM
- Estimated container quantity
- Estimated total FOB local shipping costs

## User Inputs

### Global Shipping Inputs
- Factory country
- Factory province
- Factory city
- Factory address or industrial zone (optional)
- Port of loading
- Container type: 20GP / 40GP / 40HQ
- Exchange rate (RMB per USD), editable by user
- Container capacity in CBM, editable by user
- Cost calculation mode: AI search or manual entry
- Cost allocation method: CBM by default

### Product Inputs
For each SKU:
- SKU / Item Number
- Product name
- Factory price type: EXW or tax-included factory price
- Factory price in RMB per piece
- Carton length in cm
- Carton width in cm
- Carton height in cm
- Pieces per carton
- Order quantity in pieces
- Optional supplier-provided CBM per carton
- Optional gross weight per carton
- Optional net weight per piece

## AI Shipping Cost Search

When the user provides factory location, port of loading, and container type, the AI should search for estimated shipping costs, including:
- Factory-to-port trucking fee
- THC
- Documentation fee
- Export customs declaration fee
- VGM fee, if applicable
- Port security or port miscellaneous charges
- Seal fee, if applicable
- Other applicable origin FOB local charges

The AI must:
- Search using the exact factory location and port specified by the user.
- Distinguish per-container, per-shipment, per-CBM, and per-weight charges.
- Distinguish estimated prices from confirmed forwarder quotations.
- Provide source, date, currency, and pricing basis for each result.
- Avoid duplicate charges.
- Never invent a price if reliable information is unavailable.
- Allow the user to edit all AI-retrieved costs.

## Calculation Rules

1. Carton CBM:
   carton_length_cm × carton_width_cm × carton_height_cm / 1,000,000

2. CBM per piece:
   carton_cbm / pieces_per_carton

3. Carton quantity:
   ceiling(order_qty_pcs / pieces_per_carton)

4. Actual packed quantity:
   carton_quantity × pieces_per_carton

5. Total shipment CBM:
   carton_quantity × carton_cbm

6. Container quantity:
   ceiling(total_shipment_cbm / container_capacity_cbm)

7. Factory USD price:
   factory_price_rmb / exchange_rate

8. Total shipping cost:
   Sum all shipping costs according to their charging basis:
   - Per container: amount × container_quantity
   - Per shipment: amount × shipment_count
   - Per CBM: amount × total_shipment_cbm
   - Per weight: amount × chargeable_weight
   - Per piece: amount × actual_packed_quantity

9. FOB Local Charge per piece:
   For CBM allocation:
   total_allocatable_local_cost × (product_total_cbm / total_shipment_cbm) / actual_packed_quantity

10. FOB Price per piece:
    factory_usd_price + FOB_local_charge_per_piece

## Important Rules
- Use carton quantity rounded up for CBM calculations.
- Use actual packed quantity when calculating per-piece logistics cost.
- Do not treat net product weight as gross carton weight.
- Do not add trucking costs twice if they are already included in a total local-cost budget.
- Keep estimated AI-search costs separate from confirmed forwarder costs.
- Allow the user to override the exchange rate, container capacity, and shipping costs.
- Recalculate all product prices immediately after any input changes.
- Display currency and unit clearly for every cost.
- Flag missing carton dimensions, packing quantity, or factory price.
- Flag when shipment CBM exceeds the selected container capacity.
- Flag when actual gross weight exceeds any user-defined carton or container weight limit.

## Output Table
Display one row per SKU:
- SKU
- Factory RMB price
- Factory USD price
- Carton dimensions
- CBM per carton
- Pieces per carton
- Carton quantity
- Total CBM
- FOB Local Charge USD/PCS
- FOB Price USD/PCS

Also display:
- Total shipment CBM
- Estimated container quantity
- Total trucking cost
- Total port/local charges
- Total FOB local cost
- Exchange rate used
- Cost sources and search date

The calculator must clearly label AI-search results as estimates unless a confirmed quotation is provided by the user.