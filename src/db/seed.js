'use strict';

const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { getDb } = require('./database');

const CATEGORIES = [
  {
    name: 'Milkshakes',
    slug: 'milkshakes',
    description: 'Thick, velvety handcrafted milkshakes spun with small-batch ice cream, pure dairy milk, and real gourmet infusions.',
    image_url: '/images/milkshake-chocolate.jpg',
    sort_order: 1,
  },
  {
    name: 'Smoothies',
    slug: 'smoothies',
    description: 'Bright, wholesome fruit and botanical smoothies blended fresh to order with zero artificial syrups or refined shortcuts.',
    image_url: '/images/blend-pistachio.jpg',
    sort_order: 2,
  },
  {
    name: 'Ice Creams',
    slug: 'ice-creams',
    description: 'Slow-churned artisan gelato and cream scoops made from roasted nuts, real fruit purees, and aromatic whole spices.',
    image_url: '/images/icecream-strawberry.jpg',
    sort_order: 3,
  },
  {
    name: 'Signature Blends',
    slug: 'signature-blends',
    description: 'House-crafted creations exclusive to The Blend Bar — layered textures, toasted toppings, and unforgettable flavour pairings.',
    image_url: '/images/milkshake-caramel.jpg',
    sort_order: 4,
  },
  {
    name: 'Desserts',
    slug: 'desserts',
    description: 'Indulgent chilled dessert jars, sundaes, and creamy parfaits crafted to pair with your favourite shake or solo indulgence.',
    image_url: '/images/icecream-hazelnut.jpg',
    sort_order: 5,
  },
];

const PRODUCTS = [
  // Milkshakes
  {
    category_slug: 'milkshakes',
    name: 'Belgian Dark Chocolate Milkshake',
    slug: 'belgian-dark-chocolate-milkshake',
    short_description: '70% single-origin cocoa blended with creamy chocolate gelato and dark fudge ribbons.',
    description: 'Indulge in our richest classic. We slow-blend 70% Belgian dark chocolate ganache with chilled full-cream milk and two generous scoops of house chocolate gelato, topped with whipped Chantilly cream and freshly shaved cocoa curls. Perfectly balanced — deeply chocolaty without ever feeling overly sweet.',
    price: 249,
    compare_price: 289,
    image_url: '/images/milkshake-chocolate.jpg',
    image_alt: 'Belgian dark chocolate milkshake in a tall fluted glass topped with whipped cream and cocoa shavings',
    volume: '350 ml',
    ingredients: 'Belgian dark chocolate (70%), chilled full-cream milk, house chocolate gelato, whipped cream, cocoa nibs',
    is_available: 1,
    is_featured: 1,
    is_bestseller: 1,
    meta_title: 'Belgian Dark Chocolate Milkshake | Order Online – The Blend Bar',
    meta_description: 'Order our rich Belgian Dark Chocolate Milkshake made with 70% cocoa and artisan gelato. Freshly blended beverage delivery from The Blend Bar.',
  },
  {
    category_slug: 'milkshakes',
    name: 'Madagascar Vanilla Bean Shake',
    slug: 'madagascar-vanilla-bean-shake',
    short_description: 'Classic creamy milkshake speckled with real Madagascar bourbon vanilla pods and caramel drizzle.',
    description: 'Timeless simplicity crafted to perfection. Whole Madagascar vanilla bean pods are steeped gently into sweet cream before churning into silky gelato, then blended to an ultra-smooth pour finished with warm golden honey-caramel swirl.',
    price: 199,
    compare_price: null,
    image_url: '/images/milkshake-vanilla.jpg',
    image_alt: 'Creamy Madagascar vanilla bean milkshake with golden caramel drizzle in a minimalist glass',
    volume: '350 ml',
    ingredients: 'Madagascar vanilla bean gelato, chilled milk, organic raw cane sugar, light golden caramel drizzle',
    is_available: 1,
    is_featured: 0,
    is_bestseller: 0,
    meta_title: 'Madagascar Vanilla Bean Milkshake – The Blend Bar',
    meta_description: 'Smooth, aromatic Madagascar Vanilla Bean Milkshake made with real vanilla pods and artisan cream gelato. Order online for doorstep delivery.',
  },
  {
    category_slug: 'milkshakes',
    name: 'Salted Caramel Biscuit Shake',
    slug: 'salted-caramel-biscuit-shake',
    short_description: 'House-cooked sea-salted amber caramel spun with spiced biscuit crumble and velvety cream.',
    description: 'Slow-simmered golden caramel meets flaky sea salt and crisp caramelized biscuit crumbles. Blended thick with sweet cream ice cream, crowned with pillowy cream and a whole buttery biscuit on the rim for the ultimate crunch-meets-sip experience.',
    price: 269,
    compare_price: 299,
    image_url: '/images/milkshake-caramel.jpg',
    image_alt: 'Salted caramel biscuit milkshake with golden caramel drip and biscuit crumble on cream stone',
    volume: '350 ml',
    ingredients: 'Salted amber caramel sauce, caramelized spiced biscuits, vanilla cream gelato, chilled milk, sea salt',
    is_available: 1,
    is_featured: 1,
    is_bestseller: 1,
    meta_title: 'Salted Caramel Biscuit Milkshake – The Blend Bar',
    meta_description: 'Try our signature Salted Caramel Biscuit Milkshake with house-made amber caramel and spiced cookie crumble. Delivered chilled by The Blend Bar.',
  },

  // Smoothies
  {
    category_slug: 'smoothies',
    name: 'Mango Passion Sunrise Smoothie',
    slug: 'mango-passion-sunrise-smoothie',
    short_description: 'Sun-ripened Alphonso mango blended with tangy passionfruit puree and silky Greek yogurt.',
    description: 'Tropical sunshine in a glass. We blend luscious Alphonso mango pulp with bright passionfruit notes, creamy strained Greek yogurt, and a hint of raw wildflower honey for a naturally refreshing, nutrient-rich smoothie perfect any time of day.',
    price: 229,
    compare_price: null,
    image_url: '/images/smoothie-mango.jpg',
    image_alt: 'Golden Alphonso mango passionfruit smoothie in a sleek ribbed glass',
    volume: '350 ml',
    ingredients: 'Alphonso mango puree, passionfruit juice, strained Greek yogurt, wildflower honey, chilled spring water',
    is_available: 1,
    is_featured: 0,
    is_bestseller: 1,
    meta_title: 'Mango Passion Sunrise Smoothie | Fresh Delivery – The Blend Bar',
    meta_description: 'Refresh yourself with our Mango Passion Sunrise Smoothie made with real Alphonso mango and Greek yogurt. Order fresh smoothies online.',
  },
  {
    category_slug: 'smoothies',
    name: 'Wild Berry Blush Smoothie',
    slug: 'wild-berry-blush-smoothie',
    short_description: 'Antioxidant-rich strawberries, blueberries, and banana whipped with creamy probiotic yogurt.',
    description: 'Bursting with orchard berries in a delicate pastel pink pour. Fresh strawberries and plump blueberries are lightly sweetened with ripe banana and blended with silky yogurt for a velvety, bright, and wholesome everyday blend.',
    price: 259,
    compare_price: 289,
    image_url: '/images/smoothie-berry.jpg',
    image_alt: 'Pastel pink wild berry smoothie topped with freeze-dried raspberry crumbles in a fluted glass',
    volume: '350 ml',
    ingredients: 'Strawberries, blueberries, ripe banana, probiotic yogurt, toasted oat milk splash, crushed berries',
    is_available: 1,
    is_featured: 1,
    is_bestseller: 0,
    meta_title: 'Wild Berry Blush Smoothie – The Blend Bar',
    meta_description: 'Wholesome Wild Berry Blush Smoothie crafted with fresh strawberries, blueberries, and creamy yogurt. Order online from The Blend Bar.',
  },
  {
    category_slug: 'smoothies',
    name: 'Matcha Avocado Glow Smoothie',
    slug: 'matcha-avocado-glow-smoothie',
    short_description: 'Ceremonial Japanese matcha whisked with creamy ripe avocado, oat milk, and soft honey.',
    description: 'Calm, green energy poured into a chilled glass. First-harvest ceremonial matcha brings delicate earthy sweetness paired with buttery Hass avocado, creamy barista oat milk, and a whisper of vanilla for a silky satin finish.',
    price: 279,
    compare_price: null,
    image_url: '/images/smoothie-matcha.jpg',
    image_alt: 'Pastel sage green matcha avocado smoothie topped with subtle crushed pistachio garnish',
    volume: '350 ml',
    ingredients: 'Ceremonial matcha green tea, ripe avocado, oat milk, organic honey, hint of vanilla',
    is_available: 1,
    is_featured: 0,
    is_bestseller: 0,
    meta_title: 'Matcha Avocado Glow Smoothie – The Blend Bar',
    meta_description: 'Energize cleanly with our Matcha Avocado Glow Smoothie blending ceremonial matcha, creamy avocado, and oat milk at The Blend Bar.',
  },

  // Ice Creams
  {
    category_slug: 'ice-creams',
    name: 'Roasted Hazelnut Gelato',
    slug: 'roasted-hazelnut-gelato',
    short_description: 'Slow-churned Italian-style hazelnut gelato crowned with warm crushed toasted hazelnuts.',
    description: 'Made from Piedmont-style roasted hazelnuts ground into a fragrant praline butter, then folded into our slow-churned cream base for an extraordinarily dense, nutty, melt-in-your-mouth scoop finished with golden toasted nut crunch.',
    price: 189,
    compare_price: null,
    image_url: '/images/icecream-hazelnut.jpg',
    image_alt: 'Two scoops of roasted hazelnut gelato in a matte cream ceramic bowl with crushed hazelnuts',
    volume: '180 g (2 scoops)',
    ingredients: 'Roasted hazelnut praline paste, fresh dairy cream, whole milk, cane sugar, crushed hazelnuts',
    is_available: 1,
    is_featured: 0,
    is_bestseller: 1,
    meta_title: 'Roasted Hazelnut Gelato | Artisan Ice Cream – The Blend Bar',
    meta_description: 'Creamy, nutty Roasted Hazelnut Gelato churned in small batches with real praline paste and toasted hazelnuts. Delivered chilled.',
  },
  {
    category_slug: 'ice-creams',
    name: 'Strawberry Rose Cream',
    slug: 'strawberry-rose-cream',
    short_description: 'Delicate blush pink strawberry ice cream infused with fragrant organic rosewater and dried petals.',
    description: 'Soft, floral, and delightfully nostalgic. Sweet macerated strawberries are churned gently with fresh dairy cream and a subtle drop of food-grade Damascus rosewater, garnished with edible dried rose petals in our chilled dessert cup.',
    price: 179,
    compare_price: null,
    image_url: '/images/icecream-strawberry.jpg',
    image_alt: 'Pastel blush strawberry rose ice cream scoops in a beige stoneware bowl with dried rose petals',
    volume: '180 g (2 scoops)',
    ingredients: 'Fresh strawberry compote, dairy cream, Damascus rosewater, raw sugar, edible rose petals',
    is_available: 1,
    is_featured: 1,
    is_bestseller: 0,
    meta_title: 'Strawberry Rose Cream Ice Cream – The Blend Bar',
    meta_description: 'Order delicate Strawberry Rose Cream artisan ice cream crafted with real strawberries and organic rose petals from The Blend Bar.',
  },
  {
    category_slug: 'ice-creams',
    name: 'Espresso Fudge Swirl',
    slug: 'espresso-fudge-swirl',
    short_description: 'Cold-brewed Arabica espresso ice cream layered with silky dark chocolate fudge ribbons.',
    description: 'For true coffee-and-dessert devotees. Single-origin Chikmagalur Arabica beans are cold-steeped overnight in rich cream before churning and marbling generously with glossy house dark fudge sauce.',
    price: 199,
    compare_price: 229,
    image_url: '/images/icecream-hazelnut.jpg',
    image_alt: 'Velvety espresso fudge swirl artisan gelato served in a minimalist ceramic bowl',
    volume: '180 g (2 scoops)',
    ingredients: 'Cold-brewed Arabica espresso, dairy cream, dark chocolate fudge ribbon, cane sugar',
    is_available: 1,
    is_featured: 0,
    is_bestseller: 0,
    meta_title: 'Espresso Fudge Swirl Gelato – The Blend Bar',
    meta_description: 'Rich Arabica Espresso Fudge Swirl ice cream marbled with dark chocolate fudge. Small-batch artisan gelato from The Blend Bar.',
  },

  // Signature Blends
  {
    category_slug: 'signature-blends',
    name: 'Pistachio Cardamom Cloud',
    slug: 'pistachio-cardamom-cloud',
    short_description: 'House signature pastel pistachio blend perfumed with green cardamom and velvety sea-salt foam.',
    description: 'Our most photographed signature creation. Roasted Iranian pistachios and aromatic crushed green cardamom pods are blended silky smooth, topped with a thick cloud of lightly salted mascarpone cream and emerald pistachio dust.',
    price: 319,
    compare_price: 359,
    image_url: '/images/blend-pistachio.jpg',
    image_alt: 'Pistachio cardamom cloud blended drink in a fluted glass topped with cream foam and crushed pistachios',
    volume: '380 ml',
    ingredients: 'Roasted pistachio paste, green cardamom pods, chilled whole milk, vanilla gelato, salted cream cloud',
    is_available: 1,
    is_featured: 1,
    is_bestseller: 1,
    meta_title: 'Pistachio Cardamom Cloud Signature Blend – The Blend Bar',
    meta_description: 'Taste our iconic Pistachio Cardamom Cloud blend featuring roasted pistachios, green cardamom, and velvety cream foam at The Blend Bar.',
  },
  {
    category_slug: 'signature-blends',
    name: 'Biscoff Velvet Blend',
    slug: 'biscoff-velvet-blend',
    short_description: 'Warm cinnamon-caramel cookie butter spun extra thick with golden cream and spiced crumbles.',
    description: 'A luscious harmony of toasted brown sugar, warm cinnamon, and silky cream. We blend two full spoons of genuine caramelized cookie butter into sweet cream gelato, finished with whipped swirl and crisp cookie dust.',
    price: 299,
    compare_price: 339,
    image_url: '/images/milkshake-caramel.jpg',
    image_alt: 'Biscoff velvet signature thick blended shake with caramel drizzle and spiced biscuit garnish',
    volume: '380 ml',
    ingredients: 'Caramelized biscuit spread, vanilla bean gelato, cinnamon, chilled milk, spiced cookie crumbs',
    is_available: 1,
    is_featured: 1,
    is_bestseller: 1,
    meta_title: 'Biscoff Velvet Signature Blend – The Blend Bar',
    meta_description: 'Velvety Biscoff cookie butter signature shake topped with golden caramel and spiced biscuit crumble. Order fresh online from The Blend Bar.',
  },
  {
    category_slug: 'signature-blends',
    name: 'Toasted Mocha Velvet',
    slug: 'toasted-mocha-velvet',
    short_description: 'Single-origin espresso and Belgian cocoa blended silky cold with toasted caramel cream.',
    description: 'Where artisan coffeehouse meets modern dessert bar. Freshly pulled espresso meets dark cocoa syrup, chilled milk, and silky cream ice cream, topped with cocoa-dusted cloud foam for a deeply aromatic afternoon pick-me-up.',
    price: 289,
    compare_price: null,
    image_url: '/images/milkshake-chocolate.jpg',
    image_alt: 'Toasted mocha velvet signature blended drink crowned with whipped cream and chocolate curls',
    volume: '380 ml',
    ingredients: 'Arabica espresso shot, Belgian cocoa, sweet cream gelato, chilled milk, whipped cream, cocoa dust',
    is_available: 1,
    is_featured: 0,
    is_bestseller: 0,
    meta_title: 'Toasted Mocha Velvet Signature Blend – The Blend Bar',
    meta_description: 'Indulge in our Toasted Mocha Velvet blend combining Arabica espresso with rich Belgian chocolate at The Blend Bar.',
  },

  // Desserts
  {
    category_slug: 'desserts',
    name: 'Warm Brownie Sundae Jar',
    slug: 'warm-brownie-sundae-jar',
    short_description: 'Fudgy dark chocolate walnut brownie layered with vanilla bean gelato and glossy fudge sauce.',
    description: 'Layered goodness crafted for spooning straight from the jar. Chunks of dense, crackly-top dark chocolate brownie nestle between swirls of cold Madagascar vanilla gelato and velvety warm-style cocoa ganache.',
    price: 249,
    compare_price: 279,
    image_url: '/images/milkshake-chocolate.jpg',
    image_alt: 'Warm chocolate brownie sundae layered with velvety cream and dark chocolate shavings',
    volume: '250 g jar',
    ingredients: 'Dark chocolate fudge brownie, Madagascar vanilla gelato, cocoa ganache, chocolate curls',
    is_available: 1,
    is_featured: 0,
    is_bestseller: 1,
    meta_title: 'Warm Brownie Sundae Jar | Dessert Delivery – The Blend Bar',
    meta_description: 'Order our decadent Warm Brownie Sundae Jar layered with fudgy chocolate brownie, vanilla gelato, and rich fudge ganache.',
  },
  {
    category_slug: 'desserts',
    name: 'Hazelnut Tiramisu Parfait',
    slug: 'hazelnut-tiramisu-parfait',
    short_description: 'Whipped mascarpone cream layered with espresso-soaked sponge and roasted hazelnut crunch.',
    description: 'Our lighter, modern take on the Italian classic. Airy sweetened mascarpone alternates with delicate ladyfinger sponge brushed in fresh Arabica espresso, finished with roasted hazelnut dust and Dutch-process cocoa.',
    price: 269,
    compare_price: null,
    image_url: '/images/icecream-hazelnut.jpg',
    image_alt: 'Hazelnut tiramisu parfait dessert layered with cream and roasted crushed hazelnuts',
    volume: '220 g cup',
    ingredients: 'Mascarpone cream, espresso-soaked sponge, roasted hazelnut praline, Dutch cocoa powder',
    is_available: 1,
    is_featured: 0,
    is_bestseller: 0,
    meta_title: 'Hazelnut Tiramisu Parfait – The Blend Bar',
    meta_description: 'Silky mascarpone cream, espresso sponge, and toasted hazelnuts in our Hazelnut Tiramisu Parfait cup. Delivered chilled.',
  },
  {
    category_slug: 'desserts',
    name: 'Rose Berry Panna Cotta',
    slug: 'rose-berry-panna-cotta',
    short_description: 'Silky vanilla cream panna cotta crowned with tangy strawberry-rose compote and petals.',
    description: 'Barely set, impossibly delicate, and finished with jewel-toned fruit. Infused vanilla cream is chilled to a gentle wobble and paired with bright slow-simmered strawberry-rose compote for a refreshing end to any meal.',
    price: 219,
    compare_price: null,
    image_url: '/images/icecream-strawberry.jpg',
    image_alt: 'Rose berry panna cotta dessert topped with blush strawberry compote and dried rose petals',
    volume: '200 g cup',
    ingredients: 'Fresh cream, Madagascar vanilla, organic strawberry compote, rosewater, dried petals',
    is_available: 1,
    is_featured: 0,
    is_bestseller: 0,
    meta_title: 'Rose Berry Panna Cotta | Order Desserts – The Blend Bar',
    meta_description: 'Delicate vanilla panna cotta topped with fresh strawberry-rose compote. Order artisan desserts online from The Blend Bar.',
  },
];

const BLOG_POSTS = [
  {
    title: 'Top 10 Milkshake Flavours Every Dessert Lover Should Try',
    slug: 'top-10-milkshake-flavours-every-dessert-lover-should-try',
    excerpt: 'From velvety Belgian dark chocolate to fragrant pistachio cardamom cloud, explore the ten unforgettable milkshake flavours redefining modern dessert bars.',
    featured_image: '/images/blog-top-milkshakes.jpg',
    image_alt: 'Four artisan milkshakes in chocolate, vanilla caramel, strawberry blush, and pistachio lined on a cream stone counter',
    author: 'Ananya Mehta',
    category: 'Flavour Guide',
    keywords: 'best milkshake flavours, artisan milkshakes, gourmet shakes, milkshake delivery, dessert drinks',
    meta_title: 'Top 10 Milkshake Flavours Every Dessert Lover Should Try | The Blend Bar',
    meta_description: 'Discover the top 10 gourmet milkshake flavours — from Belgian Dark Chocolate to Biscoff Velvet and Pistachio Cardamom. Taste artisan blends online.',
    reading_time: '6 min read',
    published_at: '2026-11-28 10:00:00',
    content: `
<p>A truly memorable milkshake is far more than cold milk and sweet syrup. When crafted with slow-churned gelato, real roasted nuts, whole vanilla pods, and high-percentage cocoa, a shake transforms into a complete dessert experience. Whether you love classic comfort or bold modern infusions, these ten flavours belong at the top of every dessert lover's tasting list.</p>

<h2>1. Belgian Dark Chocolate Fudge</h2>
<p>Rich, glossy, and deeply aromatic, dark chocolate remains the undisputed crown jewel of milkshake menus. Using 70% cocoa balances sweetness with nuanced bitterness, letting every sip feel indulgent rather than heavy. Craving one right now? Try our bestselling <a href="/product/belgian-dark-chocolate-milkshake">Belgian Dark Chocolate Milkshake</a>.</p>

<h2>2. Pistachio Cardamom Cloud</h2>
<p>Inspired by heritage mithai and modern café minimalism, roasted emerald pistachios meet freshly crushed green cardamom pods under a delicate salted cream cap. It is subtle, nutty, floral, and wildly unforgettable — explore our <a href="/product/pistachio-cardamom-cloud">Pistachio Cardamom Cloud</a> from our Signature Blends collection.</p>

<h2>3. Salted Caramel Biscuit</h2>
<p>Golden amber caramel simmered slowly with flaky sea salt brings sweet-and-savoury tension that keeps you reaching back for another sip. Fold in crushed caramelized biscuits for gentle texture and toasted warmth, just like our <a href="/product/salted-caramel-biscuit-shake">Salted Caramel Biscuit Shake</a>.</p>

<h2>4. Madagascar Vanilla Bean</h2>
<p>Never underestimate a great vanilla shake. Real speckled vanilla pods bring delicate floral notes that pair seamlessly with brownies, cookies, or a quiet sunlit afternoon. Taste the difference of real beans in our <a href="/product/madagascar-vanilla-bean-shake">Madagascar Vanilla Bean Shake</a>.</p>

<h2>5. Biscoff Velvet Cookie Butter</h2>
<p>Warm cinnamon, caramelized brown sugar, and buttery speculoos spread have turned this modern favourite into a global icon. Blended thick with sweet cream gelato, our <a href="/product/biscoff-velvet-blend">Biscoff Velvet Blend</a> delivers cozy bakery nostalgia in every chilled sip.</p>

<h2>6. Strawberry Rose Cream</h2>
<p>Moving beyond artificial pink syrups, fresh macerated strawberries lifted with a whisper of organic Damascus rosewater create a pastel, garden-fresh milkshake that feels light and romantic.</p>

<h2>7. Roasted Hazelnut Praline</h2>
<p>Think smooth café gianduja poured into a frosted glass. Stone-ground toasted hazelnuts lend incredible depth and silkiness — especially irresistible when topped with crushed caramelized nuts.</p>

<h2>8. Toasted Mocha Velvet</h2>
<p>For afternoons that demand both dessert and coffee, blending single-origin Arabica espresso with dark cocoa gelato yields a cool, bittersweet mocha powerhouse. Sample it in our <a href="/product/toasted-mocha-velvet">Toasted Mocha Velvet</a>.</p>

<h2>9. Alphonso Mango Cream</h2>
<p>When summer peaks in India, velvety Alphonso mangoes blended with sweet cream ice cream become pure liquid sunshine — vibrant, fragrant, and naturally sweet.</p>

<h2>10. Toasted Coconut &amp; White Chocolate</h2>
<p>Silky white chocolate paired with lightly browned coconut flakes adds tropical delicacy and soft creamy sweetness that stands out from conventional chocolate menus.</p>

<blockquote>Pro tip from The Blend Bar: Always enjoy thick artisan shakes within 15–20 minutes of delivery, or chill them briefly in the fridge while keeping whipped cream toppings cool for ideal silky texture.</blockquote>

<h2>Ready to Discover Your New Favourite?</h2>
<p>Browse our full handcrafted <a href="/category/milkshakes">Milkshakes menu</a> and exclusive <a href="/category/signature-blends">Signature Blends</a> to enjoy freshly spun dessert drinks delivered right to your door with Cash on Delivery available.</p>
`,
  },
  {
    title: "Milkshakes vs Smoothies: What's the Difference?",
    slug: 'milkshakes-vs-smoothies-whats-the-difference',
    excerpt: 'Confused between a creamy milkshake and a refreshing fruit smoothie? Here is a clear breakdown of ingredients, texture, nutrition, and when to order each.',
    featured_image: '/images/milkshake-caramel.jpg',
    image_alt: 'Artisan salted caramel milkshake styled beside neutral stoneware highlighting creamy dessert texture',
    author: 'Rohan Kapoor',
    category: 'Nutrition & Craft',
    keywords: 'milkshake vs smoothie, difference between milkshake and smoothie, healthy smoothies, dessert milkshakes',
    meta_title: "Milkshakes vs Smoothies: What's the Difference? | The Blend Bar",
    meta_description: 'Learn the key differences between milkshakes and smoothies — base ingredients, texture, sugar content, calories, and how to pick the right blend for your mood.',
    reading_time: '5 min read',
    published_at: '2026-12-03 11:30:00',
    content: `
<p>Walk into any modern beverage bar and two beloved classics sit side by side: thick, indulgent milkshakes and vibrant, fruit-forward smoothies. Although both are blended cold and served in tall chilled glasses, their ingredients, nutritional profiles, and ideal occasions are wonderfully distinct.</p>

<h2>Core Ingredients: Gelato vs Whole Fruit</h2>
<p>The clearest difference begins in the blender pitcher:</p>
<ul>
  <li><strong>Milkshakes</strong> are built around ice cream or artisan gelato and dairy milk (or cream). Flavour comes from real cocoa, roasted nut pralines, caramel, vanilla pods, and biscuits — designed purely for rich dessert pleasure.</li>
  <li><strong>Smoothies</strong> start with whole fruits, natural purees, yogurt, or plant-based milk like oat or almond milk. Sweeteners remain minimal (often ripe banana or raw honey), letting natural fruit acidity shine.</li>
</ul>

<h2>Texture and Temperature</h2>
<p>Milkshakes feel velvety, dense, and spoon-thick thanks to milkfat and aeration from slow-churned ice cream. A great shake — like our <a href="/product/salted-caramel-biscuit-shake">Salted Caramel Biscuit Shake</a> — coats the glass in glossy ribbons. Smoothies, by contrast, carry a slightly lighter, frostier, refreshing body built to hydrate and energize.</p>

<h2>Nutrition Snapshot</h2>
<p>Because smoothies keep whole fruit pulp and skins, they generally provide more dietary fibre, vitamin C, and antioxidants. Pairing berries with probiotic yogurt — as we do in our <a href="/product/wild-berry-blush-smoothie">Wild Berry Blush Smoothie</a> — also adds gut-friendly cultures and balanced protein. Milkshakes offer comforting calcium and decadent energy, making them ideal as an occasional treat or shared celebration dessert.</p>

<h2>Which Should You Choose Today?</h2>
<h3>Choose a Smoothie When:</h3>
<ul>
  <li>You want a cool morning boost or post-walk refreshment.</li>
  <li>You crave bright tropical or tangy flavours like our <a href="/product/mango-passion-sunrise-smoothie">Mango Passion Sunrise Smoothie</a>.</li>
  <li>You prefer steady natural energy from <a href="/product/matcha-avocado-glow-smoothie">Matcha Avocado Glow</a>.</li>
</ul>

<h3>Choose a Milkshake When:</h3>
<ul>
  <li>You are winding down after dinner and want dessert in a glass.</li>
  <li>You love rich cocoa, espresso, cookie butter, or toasted caramel notes.</li>
  <li>You are celebrating a milestone or sharing treats with friends!</li>
</ul>

<h2>The Best of Both Worlds at The Blend Bar</h2>
<p>You never have to settle for just one side of the menu. Explore our wholesome <a href="/category/smoothies">Smoothies</a> for sunlit mornings and our rich <a href="/category/milkshakes">Milkshakes</a> for cosy evenings — all blended fresh to order.</p>
`,
  },
  {
    title: 'How to Make the Perfect Chocolate Milkshake at Home',
    slug: 'how-to-make-the-perfect-chocolate-milkshake-at-home',
    excerpt: 'Master café-style thick chocolate milkshakes in your own kitchen with five simple secrets: gelato temperature, real cocoa ganache, and gentle blending.',
    featured_image: '/images/milkshake-chocolate.jpg',
    image_alt: 'Homemade-style Belgian dark chocolate milkshake in a chilled tall glass with whipped cream',
    author: 'Priya Nair',
    category: 'Recipes',
    keywords: 'how to make chocolate milkshake, homemade chocolate milkshake recipe, thick milkshake tips, belgian chocolate shake',
    meta_title: 'How to Make the Perfect Chocolate Milkshake at Home | The Blend Bar',
    meta_description: 'Step-by-step recipe and pro barista secrets for making a thick, velvety café-quality chocolate milkshake at home in just 5 minutes.',
    reading_time: '5 min read',
    published_at: '2026-12-08 09:15:00',
    content: `
<p>Making a chocolate milkshake at home sounds effortless, yet so many homemade blends turn out thin, foamy, or overly icy. At The Blend Bar, we rely on a handful of quiet technique rules that turn everyday pantry staples into a thick, glossy café masterpiece in under five minutes.</p>

<h2>Ingredients You Will Need (Serves 2)</h2>
<ul>
  <li>4 generous scoops (about 240 g) of high-quality chocolate or vanilla bean ice cream</li>
  <li>180 ml chilled full-cream milk (or barista oat milk for a creamy twist)</li>
  <li>2 tablespoons dark chocolate ganache or melted 70% dark chocolate</li>
  <li>1 tablespoon unsweetened Dutch-process cocoa powder</li>
  <li>1/4 teaspoon pure vanilla extract and a tiny pinch of fine sea salt</li>
  <li>Optional garnish: lightly whipped cream and shaved dark chocolate</li>
</ul>

<h2>5 Barista Secrets for Ultra-Thick Texture</h2>
<ol>
  <li><strong>Chill your glasses first:</strong> Place two tall glasses in the freezer for 10 minutes before blending. Cold glass preserves silky thickness and slows melting.</li>
  <li><strong>Skip the ice cubes:</strong> Ice waters down flavour and introduces grainy crystals. Rely on firm, frosty ice cream for temperature instead.</li>
  <li><strong>Temper the ice cream:</strong> Let your tub rest on the counter for 4 minutes so it softens just enough to blend smoothly without overworking the blades.</li>
  <li><strong>Add a pinch of sea salt:</strong> Just a tiny fleck sharpens dark cocoa notes and balances sweetness dramatically.</li>
  <li><strong>Pulse gently, don't whip forever:</strong> Blend on medium-low for 15–20 seconds until smooth and glossy. Over-blending melts the dairy and creates airy foam.</li>
</ol>

<h2>Step-by-Step Method</h2>
<p>Drizzle a thin ribbon of melted chocolate around the inside wall of your chilled glass and let it set briefly in the freezer. In a blender jar, pour the cold milk first (so blades catch effortlessly), then add cocoa powder, ganache, vanilla, sea salt, and softened ice cream. Pulse until thick enough to gently coat the back of a spoon.</p>

<p>Pour slowly into your frosted glasses, crown with softly whipped cream, and scatter dark chocolate shavings over the peak. Serve immediately with wide paper or steel straws.</p>

<blockquote>Short on time or missing good gelato? Skip the cleanup and order our freshly spun <a href="/product/belgian-dark-chocolate-milkshake">Belgian Dark Chocolate Milkshake</a> or pair it with a <a href="/product/warm-brownie-sundae-jar">Warm Brownie Sundae Jar</a> for effortless chocolate bliss.</blockquote>

<h2>Keep Exploring</h2>
<p>Love pairing coffee and cocoa? Try adding one chilled shot of strong espresso to the recipe above for a homemade twist on our <a href="/product/toasted-mocha-velvet">Toasted Mocha Velvet</a>, or browse all desserts in our <a href="/shop">online shop</a>.</p>
`,
  },
  {
    title: '7 Refreshing Smoothie Ideas for Summer',
    slug: '7-refreshing-smoothie-ideas-for-summer',
    excerpt: 'Beat the heat naturally with seven cooling, vibrant summer smoothie combinations packed with seasonal mango, orchard berries, matcha, and probiotic yogurt.',
    featured_image: '/images/blend-pistachio.jpg',
    image_alt: 'Chilled pastel green blended smoothie garnished with crushed pistachios in sunlit morning light',
    author: 'Ananya Mehta',
    category: 'Seasonal',
    keywords: 'summer smoothie ideas, refreshing smoothies, mango smoothie, healthy summer drinks, fruit smoothie delivery',
    meta_title: '7 Refreshing Smoothie Ideas for Summer | The Blend Bar',
    meta_description: 'Cool down with 7 easy, naturally sweet summer smoothie ideas featuring mango, wild berries, ceremonial matcha, cucumber mint, and creamy yogurt.',
    reading_time: '6 min read',
    published_at: '2026-12-12 14:00:00',
    content: `
<p>Warm Indian afternoons practically call for something frosty, vibrant, and deeply refreshing. Instead of sugar-heavy sodas, whole-fruit smoothies deliver cool hydration, natural sweetness, and gentle nourishment in gorgeous pastel shades. Here are seven summer smoothie combinations we love spinning all season long.</p>

<h2>1. Alphonso Mango &amp; Passionfruit Sunrise</h2>
<p>Sweet ripe mango balanced against zesty passionfruit cuts straight through midday humidity. Blended with cool Greek yogurt, it becomes a sunshine-bright staple — order it chilled as our <a href="/product/mango-passion-sunrise-smoothie">Mango Passion Sunrise Smoothie</a>.</p>

<h2>2. Wild Berry &amp; Probiotic Yogurt Blush</h2>
<p>Strawberries, blueberries, and half a frozen banana deliver berry aroma and gorgeous blush colour while staying naturally tangy. Try our handcrafted <a href="/product/wild-berry-blush-smoothie">Wild Berry Blush Smoothie</a> for an afternoon lift.</p>

<h2>3. Ceremonial Matcha &amp; Avocado Cream</h2>
<p>Rich in antioxidants and calming L-theanine, iced matcha blended with silky avocado and oat milk refreshes without coffee jitters. Explore our velvety <a href="/product/matcha-avocado-glow-smoothie">Matcha Avocado Glow Smoothie</a>.</p>

<h2>4. Cucumber, Mint &amp; Tender Coconut</h2>
<p>Combine crisp peeled cucumber, a handful of fresh mint leaves, chilled tender coconut water, and lime zest for the lightest post-commute cooler imaginable.</p>

<h2>5. Peach, Cardamom &amp; Honey Lassi</h2>
<p>Give classic Indian lassi a modern twist with juicy summer peaches, thick curd, a pinch of green cardamom, and golden wildflower honey.</p>

<h2>6. Watermelon, Rose &amp; Chia Freeze</h2>
<p>Frozen watermelon cubes blended with a drop of edible rosewater and soaked chia seeds make an ultra-hydrating pink slush bursting with delicate summer scent.</p>

<h2>7. Roasted Almond, Banana &amp; Cold Brew</h2>
<p>When you want summer energy and brunch in a single glass, blend frozen banana, chilled cold-brew coffee, unsweetened almond butter, and a touch of cinnamon.</p>

<h2>Smart Tip for Thicker Summer Smoothies</h2>
<p>Freeze ripe fruits flat on parchment trays overnight instead of dumping ice directly into your blender. Frozen fruit produces velvety gelato-like creaminess without diluting flavour.</p>

<p>Want summer blended for you? Explore our complete <a href="/category/smoothies">Smoothies collection</a> for fast chilled beverage delivery.</p>
`,
  },
  {
    title: "Why Ice Cream Is Everyone's Favourite Dessert",
    slug: 'why-ice-cream-is-everyones-favourite-dessert',
    excerpt: 'From velvety mouthfeel science to nostalgic childhood evenings, uncover why small-batch artisan ice cream and gelato remain timeless across every generation.',
    featured_image: '/images/icecream-strawberry.jpg',
    image_alt: 'Scoops of pastel blush strawberry rose artisan ice cream garnished with rose petals in a ceramic cup',
    author: 'Rohan Kapoor',
    category: 'Culture & Story',
    keywords: 'artisan ice cream, gelato vs ice cream, why people love ice cream, dessert delivery, handcrafted ice cream',
    meta_title: "Why Ice Cream Is Everyone's Favourite Dessert | The Blend Bar",
    meta_description: 'Discover the science, craftsmanship, and nostalgia behind why ice cream and artisan gelato remain the world’s most beloved dessert across every age.',
    reading_time: '5 min read',
    published_at: '2026-12-18 16:45:00',
    content: `
<p>Trends in pastry and beverages arrive and fade each season, yet one timeless classic never leaves the table: ice cream. From warm seaside evenings to quiet late-night celebrations, a perfectly churned scoop carries an unmatched ability to slow time and spark instant joy.</p>

<h2>The Magic of Sensory Contrast</h2>
<p>Few desserts engage as many senses at once. First comes the cool temperature contrast against warm evening air. Then, tiny suspended butterfat globules gently coat the palate, releasing roasted nut, vanilla bean, or dark cocoa aromatics right at body temperature. When slow-churned Italian-style gelato incorporates less air (overrun), every spoonful feels denser, silkier, and remarkably intense.</p>

<h2>Nostalgia Woven Into Every Scoop</h2>
<p>Psychologists often link ice cream with our happiest shared rituals — birthday cake plates, summer holidays, post-exam rewards, and unhurried walks with family. That emotional memory makes ordering two scoops feel like a small moment of celebration on an ordinary Tuesday.</p>

<h2>Artisan Ingredients Changed Everything</h2>
<p>Modern dessert lovers crave transparency and real craft rather than bright artificial dyes. Today's standout scoops highlight traceable single-origin ingredients:</p>
<ul>
  <li><strong>Real roasted nuts:</strong> Slow-ground praline butter transforms our <a href="/product/roasted-hazelnut-gelato">Roasted Hazelnut Gelato</a> into pure velvet.</li>
  <li><strong>Botanicals &amp; orchard fruit:</strong> Macerated strawberries and subtle rosewater lift our <a href="/product/strawberry-rose-cream">Strawberry Rose Cream</a> beyond ordinary pink scoops.</li>
  <li><strong>Craft coffee:</strong> Cold-steeped Indian Arabica gives our <a href="/product/espresso-fudge-swirl">Espresso Fudge Swirl</a> its bittersweet depth.</li>
</ul>

<h2>From Scoop Bowl to Signature Shake</h2>
<p>At The Blend Bar, artisan ice cream isn't just a standalone bowl — it is the velvety heart of every shake and sundae we craft, from our <a href="/product/belgian-dark-chocolate-milkshake">Belgian Dark Chocolate Milkshake</a> to our <a href="/product/warm-brownie-sundae-jar">Warm Brownie Sundae Jar</a>.</p>

<h2>Treat Yourself Tonight</h2>
<p>Browse our chilled <a href="/category/ice-creams">Ice Creams &amp; Gelato</a> and <a href="/category/desserts">Desserts menu</a> to bring small-batch sweetness straight to your living room — delivered fresh with Cash on Delivery.</p>
`,
  },
];

function seedDatabase() {
  const db = getDb();

  // 1. Seed default admin account if missing
  const existingAdmin = db.prepare('SELECT id FROM admins WHERE email = ?').get(env.adminSeed.email);
  if (!existingAdmin) {
    const hash = bcrypt.hashSync(env.adminSeed.password, 12);
    db.prepare(`
      INSERT INTO admins (name, email, password_hash, role)
      VALUES (?, ?, ?, 'admin')
    `).run(env.adminSeed.name, env.adminSeed.email, hash);
    console.log(`[SEED] Default admin created (${env.adminSeed.email})`);
  }

  // 2. Seed categories (idempotent)
  const insertCat = db.prepare(`
    INSERT OR IGNORE INTO categories (name, slug, description, image_url, sort_order)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const cat of CATEGORIES) {
    insertCat.run(cat.name, cat.slug, cat.description, cat.image_url, cat.sort_order);
  }

  // 3. Seed products only if products table is empty (keeps admin edits/deletions intact across restarts!)
  const prodCount = db.prepare('SELECT COUNT(*) AS count FROM products').get().count;
  if (prodCount === 0) {
    const getCatId = db.prepare('SELECT id FROM categories WHERE slug = ?');
    const insertProd = db.prepare(`
      INSERT INTO products (
        category_id, name, slug, short_description, description,
        price, compare_price, image_url, image_alt, volume, ingredients,
        is_available, is_featured, is_bestseller, meta_title, meta_description
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of PRODUCTS) {
      const cat = getCatId.get(p.category_slug);
      if (!cat) continue;
      insertProd.run(
        cat.id,
        p.name,
        p.slug,
        p.short_description,
        p.description,
        p.price,
        p.compare_price,
        p.image_url,
        p.image_alt,
        p.volume,
        p.ingredients,
        p.is_available,
        p.is_featured,
        p.is_bestseller,
        p.meta_title,
        p.meta_description
      );
    }
    console.log(`[SEED] Seeded ${PRODUCTS.length} products across ${CATEGORIES.length} categories.`);
  }

  // 4. Seed blog posts only if empty
  const blogCount = db.prepare('SELECT COUNT(*) AS count FROM blog_posts').get().count;
  if (blogCount === 0) {
    const insertBlog = db.prepare(`
      INSERT INTO blog_posts (
        title, slug, excerpt, content, featured_image, image_alt,
        author, category, keywords, meta_title, meta_description,
        reading_time, is_published, published_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    for (const post of BLOG_POSTS) {
      insertBlog.run(
        post.title,
        post.slug,
        post.excerpt,
        post.content.trim(),
        post.featured_image,
        post.image_alt,
        post.author,
        post.category,
        post.keywords,
        post.meta_title,
        post.meta_description,
        post.reading_time,
        post.published_at
      );
    }
    console.log(`[SEED] Seeded ${BLOG_POSTS.length} SEO blog posts.`);
  }
}

module.exports = { seedDatabase };
