Price Pulse
Know if every product is priced right, in 10 minutes.

Price Pulse is a pricing-intelligence concept for small retailers and
D2C businesses. It helps business owners compare their product prices
with comparable market listings, understand gross margins, identify
overpriced or underpriced products, and review safer pricing
recommendations.
Demo-data notice: The GreenLeaf Organics examples shown in the
current interface are synthetic. Simulated results are estimates, not
guaranteed business outcomes.

Overview
Small businesses often set prices using cost-plus rules, habit, or
occasional manual competitor checks. This can leave some products
overpriced while others are underpriced and earning unnecessarily low
margins.

Price Pulse aims to turn product, sales, and market information into
clear actions instead of asking business owners to interpret complex
analytics dashboards.
Main user journey
1. Upload a catalogue -- import product information from a CSV
   file.
2. Match comparable products -- compare equivalent products and
   normalize different pack sizes using unit prices.
3. Review market position -- see the low, median, and high market
   prices alongside the business's current price.
4. Understand the recommendation -- review the suggested price, the
   reason, the margin effect, and the minimum-margin floor.
5. Test a price -- use the interactive demo control or simulator to
   explore a price change before deciding what to do.
Features represented in the current demo
- Pricing overview: product price position and suggested actions.
- GreenLeaf Organics demo: sample store with fictional products.
- Overpriced / underpriced / well-priced labels: highlights
  products that may need attention.
- Minimum margin guardrail: recommendations are checked against a
  configurable minimum gross-margin floor.
- Unit-price comparison: supports fair comparisons across pack
  sizes, such as 500 g and 1 kg.
- Market range: displays low, median, and high comparable prices.
- Source and date labels: market observations should show where
  and when the price was collected.
- What-if interaction: allows a user to test a different price and
  see the calculated margin impact.
- Legal-data messaging: the product is designed around permitted
  sources and owner-provided data.
Example shown in the demo
The screenshots show a GreenLeaf Organics sample catalogue, including
examples such as:
  Product          Current price   Market median Demo status         Suggested
action
  Cold-Pressed              ₹520            ₹465 Overpriced               ₹469
Coconut Oil (1
L)                                                           

  Organic                   ₹140            ₹162 Underpriced              ₹158
Jaggery Powder
(500 g)                                                      
Aged Basmati              ₹610            ₹605 Well priced              Hold
Rice (5 kg)
These figures are illustrative synthetic data from the demo, not live
market quotations.
Pricing calculations
The application should use consistent definitions for its calculations.
Gross profit
Gross Profit = Selling Price - Cost Price
Gross margin percentage
Gross Margin (%) = ((Selling Price - Cost Price) / Selling Price) × 100
Unit price
Unit Price = Product Price / Pack Size
Use a consistent base unit when comparing products (for example, price
per 100 g, per kg, or per litre).
Minimum safe price
If the minimum gross-margin percentage is m:
Minimum Safe Price = Cost Price / (1 - m / 100)
A recommendation must never be below the minimum safe price. Validate
that the margin input is between 0% and 100%, and handle invalid or
missing cost/price data explicitly.
Data sources and responsible collection
Price Pulse must only use data that the business is allowed to access
and use.

Allowed approaches include:
- Product, cost, stock, and sales data uploaded by the business owner.
- Synthetic data clearly labelled as synthetic.
- Open datasets whose licences permit the intended use.
- Official APIs used according to their terms.
- Public pages only when their terms and robots.txt permit automated
  collection, with a respectful request rate.
Do not:
- Scrape behind logins or paywalls.
- Bypass CAPTCHAs, rate limits, or bot protections.
- Ignore a website's terms or robots.txt.
- Collect personal data unnecessarily.
Every market price observation should retain its source, URL where
applicable, collection date, and data status. Old observations should be
visibly marked as stale.
Important product principles
1. Compare like with like. Product identity, brand, variant, and
   pack size matter.
2. Protect the margin. Never recommend a price below the business's
   configured minimum margin.
3. Do not always race to the bottom. A higher price can be
   appropriate when the product is underpriced or differentiated.
4. Explain every recommendation. Give the owner a short reason and
   show the relevant numbers.
5. Separate facts from estimates. Clearly label synthetic data,
   assumptions, and simulated outcomes.
6. Keep the interface practical. A shop owner should be able to
   find the next action quickly.
Suggested application modules
- Landing page
- How it works
- GreenLeaf demo
- Product catalogue and CSV import
- Competitor analysis
- Product matching
- AI/rule-based recommendations
- Sales analytics
- What-if simulator
- Alerts
- Data sources and legality
- Pricing and FAQ
- Account and business settings
Suggested data model for a full backend
The following entities are recommended if the project is connected to a
persistent database:
  Entity                              Purpose
  profiles                          Authenticated user profile

  businesses                        Business account and ownership

  business_settings                 Currency and minimum-margin rules

  products                          Catalogue, cost, current price,
pack size, and stock

  sales_history                     Dated sales quantities and revenue

  competitors                       Competitor/source records

  competitor_listings               Observed competitor product prices

  product_matches                   Links between owned products and
comparable listings

  data_sources                      Source, licence/terms reference,
and collection metadata

  price_recommendations             Suggested price, reason, margin
impact, and decision status

  simulations                       What-if inputs, assumptions, and
outputs
alerts                            Price changes and product attention
alerts
For a multi-business application, enforce business-level access control
on every business-owned record. Keep secret API keys on the server,
never in browser code.
Demo success metrics
The hackathon demo can report:
- Product match accuracy: correctly matched pairs divided by all
  manually reviewed pairs.
- Guardrail compliance: recommendations at or above the configured
  floor divided by all valid recommendations. Target: 100%.
- Simulated margin impact: projected change under clearly stated
  assumptions.
- Time to first insight: time from successful upload to the first
  useful recommendation.
Do not present simulated margin improvement as realized revenue or
profit.
Current implementation notes
This README is based on the supplied Price Pulse interface screenshots.
The screenshots demonstrate the landing page, how-it-works section,
GreenLeaf demo, pricing comparison table, margin-floor control, and
interactive sample-price card.

The screenshots alone do not confirm the project's source-code
framework, live API integrations, authentication, or persistent database
configuration. Update this section once those implementation details are
verified.
Development checklist
- [ ] Confirm the framework and install dependencies.
- [ ] Configure environment variables and secrets securely.
- [ ] Implement and test CSV import validation.
- [ ] Persist products and sales history in a database.
- [ ] Implement product matching and unit normalization.
- [ ] Store source URLs and collection timestamps for market data.
- [ ] Test the minimum-margin guardrail, including edge cases.
- [ ] Save recommendation decisions and simulation history.
- [ ] Add authentication and business-level access controls.
- [ ] Test the full GreenLeaf demo journey on desktop and mobile.
Product statement
Price Pulse --- Know Your Market. Protect Your Margins. Grow Your
Business.
