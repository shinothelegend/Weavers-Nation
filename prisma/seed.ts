import { getDb } from '../src/db/index';
import { runMigration } from '../src/db/migrate';
import { weavers, designers, categories, products, productVariants, productImages, admins, media } from '../src/db/schema';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

async function seed() {
  console.log('--- Starting Weavers Nation Seed Process ---');
  await runMigration();
  const db = await getDb();

  // Wipe existing tables in reverse dependency order
  console.log('Cleaning up existing database records...');
  await db.delete(productVariants);
  await db.delete(productImages);
  await db.delete(products);
  await db.delete(weavers);
  await db.delete(designers);
  await db.delete(categories);
  await db.delete(media);
  await db.delete(admins);

  // 1. Create Default Admin
  console.log('Creating Admin account...');
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash('AdminPass123!', salt);
  await db.insert(admins).values({
    id: uuidv4(),
    email: 'admin@weaversnation.com',
    password: hashedPassword,
  });

  // Helper for media
  const createMedia = async (url: string, altText: string) => {
    const id = uuidv4();
    await db.insert(media).values({
      id,
      url,
      alt_text: altText,
      mime_type: 'image/jpeg',
      size_bytes: 245000,
    });
    return id;
  };

  // 2. Create 5 Active Categories
  console.log('Creating 5 Active Categories...');
  const catMedia1 = await createMedia('https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=80', 'Banarasi Brocades');
  const catMedia2 = await createMedia('https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=1200&q=80', 'Pashmina Shawls');
  const catMedia3 = await createMedia('https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1200&q=80', 'Chanderi Silks');
  const catMedia4 = await createMedia('https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=1200&q=80', 'Jamdani Muslin');
  const catMedia5 = await createMedia('https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1200&q=80', 'Kanjeevaram Silks');

  const cat1Id = uuidv4();
  const cat2Id = uuidv4();
  const cat3Id = uuidv4();
  const cat4Id = uuidv4();
  const cat5Id = uuidv4();

  await db.insert(categories).values([
    {
      id: cat1Id,
      slug: 'banarasi-brocades',
      name: 'Banarasi Brocades',
      description: 'Opulent silk brocades interwoven with certified gold and silver zari threads from the ghats of Varanasi.',
      image_media_id: catMedia1,
      is_active: true,
    },
    {
      id: cat2Id,
      slug: 'pashmina-cashmere-shawls',
      name: 'Pashmina Shawls',
      description: 'Finest hand-spun Changthangi cashmere woven on traditional wooden looms in the Kashmir Valley.',
      image_media_id: catMedia2,
      is_active: true,
    },
    {
      id: cat3Id,
      slug: 'chanderi-silks',
      name: 'Chanderi Silks',
      description: 'Airy, sheer hand-woven gossamer silk imbued with intricate floral motifs and historic gold borders.',
      image_media_id: catMedia3,
      is_active: true,
    },
    {
      id: cat4Id,
      slug: 'jamdani-muslin',
      name: 'Jamdani Muslin',
      description: 'UNESCO-recognized discontinuous supplementary weft technique creating floating geometric motifs.',
      image_media_id: catMedia4,
      is_active: true,
    },
    {
      id: cat5Id,
      slug: 'kanjeevaram-silks',
      name: 'Kanjeevaram Silks',
      description: 'Heavy pure mulberry silk weaves with korvai temple borders and contrasting pallus from Tamil Nadu.',
      image_media_id: catMedia5,
      is_active: true,
    },
  ]);

  // 3. Create 5 Weavers (3 PUBLISHED, 2 DRAFT)
  console.log('Creating 5 Weavers (3 PUBLISHED, 2 DRAFT)...');
  const weaverMedia1 = await createMedia('https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80', 'Master Bashir Ahmed');
  const weaverMedia2 = await createMedia('https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80', 'Ghulam Rasool Bhat');
  const weaverMedia3 = await createMedia('https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80', 'Radha Raman Devadas');
  const weaverMedia4 = await createMedia('https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80', 'Anjali Devi Chitrakar');
  const weaverMedia5 = await createMedia('https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=800&q=80', 'Sunil Mukherjee');

  const weaver1Id = uuidv4();
  const weaver2Id = uuidv4();
  const weaver3Id = uuidv4();
  const weaver4Id = uuidv4();
  const weaver5Id = uuidv4();

  await db.insert(weavers).values([
    {
      id: weaver1Id,
      slug: 'ustad-bashir-ahmed',
      name: 'Ustad Bashir Ahmed',
      location: 'Varanasi, Uttar Pradesh',
      short_description: 'Fourth-generation master weaver preserving the royal Kadwa brocade technique on pit looms.',
      biography: 'Born into a lineage of master pit loom artisans, Ustad Bashir has dedicated over 42 years to reviving Mughal-era motifs. Each piece requires two artisans working synchronously for weeks.',
      craft_tradition: 'Banarasi Kadwa Handloom',
      primary_craft: 'Silk & Zari Brocade',
      profile_media_id: weaverMedia1,
      featured: true,
      status: 'PUBLISHED',
    },
    {
      id: weaver2Id,
      slug: 'ghulam-rasool-bhat',
      name: 'Ghulam Rasool Bhat',
      location: 'Srinagar, Kashmir',
      short_description: 'National award-winning pashmina weaver and Sozni micro-needlework master from Old Srinagar.',
      biography: 'Ghulam Rasool sources raw fiber from nomadic Changpa herders at 14,000 feet, spinning yarn on charkhas before hand-weaving shawls with 0.1mm micro-embroidery stitches.',
      craft_tradition: 'Changthangi Cashmere & Sozni Needlecraft',
      primary_craft: 'Hand-spun Pashmina',
      profile_media_id: weaverMedia2,
      featured: true,
      status: 'PUBLISHED',
    },
    {
      id: weaver3Id,
      slug: 'radha-raman-devadas',
      name: 'Radha Raman Devadas',
      location: 'Kanchipuram, Tamil Nadu',
      short_description: 'Custodian of authentic three-shuttle Korvai interlocking weaving traditions.',
      biography: 'Operating traditional wooden floor looms, Devadas crafts solid-border temple sarees where body and border are woven separately and interlocked at microscopic fiber joins.',
      craft_tradition: 'Korvai Interlocked Weaving',
      primary_craft: 'Pure Mulberry Silk',
      profile_media_id: weaverMedia3,
      featured: true,
      status: 'PUBLISHED',
    },
    {
      id: weaver4Id,
      slug: 'anjali-devi-chitrakar',
      name: 'Anjali Devi Chitrakar',
      location: 'Maheshwar, Madhya Pradesh',
      short_description: 'Contemporary handloom innovator exploring natural indigo dye gradients.',
      biography: 'Anjali is pioneering geometric lightweight weave designs combining silk warp and fine cotton weft.',
      craft_tradition: 'Maheshwari Handloom',
      primary_craft: 'Silk-Cotton Blend',
      profile_media_id: weaverMedia4,
      featured: false,
      status: 'DRAFT',
    },
    {
      id: weaver5Id,
      slug: 'sunil-mukherjee',
      name: 'Sunil Mukherjee',
      location: 'Shantipur, West Bengal',
      short_description: 'Fine muslin researcher and organic cotton revivalist.',
      biography: 'Reviving antique handloom wooden shuttles and indigenous cotton varieties.',
      craft_tradition: 'Tangail & Dhaniakhali Weaving',
      primary_craft: 'Handspun Fine Muslin',
      profile_media_id: weaverMedia5,
      featured: false,
      status: 'DRAFT',
    },
  ]);

  // 4. Create 3 Designers
  console.log('Creating 3 Designers...');
  const desMedia1 = await createMedia('https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80', 'Tarunika Sen');
  const desMedia2 = await createMedia('https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80', 'Aarav Singhania');
  const desMedia3 = await createMedia('https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80', 'Meera Nambiar');

  const des1Id = uuidv4();
  const des2Id = uuidv4();
  const des3Id = uuidv4();

  await db.insert(designers).values([
    {
      id: des1Id,
      slug: 'tarunika-sen',
      name: 'Tarunika Sen',
      location: 'New Delhi, India',
      short_description: 'Harmonizing antique textile motifs with bold, sculptural contemporary drapery.',
      biography: 'Graduated from Central Saint Martins, Tarunika bridges centuries-old royal Indian weaves with Parisian architectural silhouettes, championing fair wages for rural master craftsmen.',
      design_philosophy: 'Ancient craft is not a museum piece; it is living couture when cut with modern audacity.',
      specialization: 'Architectural Haute Couture',
      profile_media_id: desMedia1,
      featured: true,
      status: 'PUBLISHED',
    },
    {
      id: des2Id,
      slug: 'aarav-singhania',
      name: 'Aarav Singhania',
      location: 'Mumbai, Maharashtra',
      short_description: 'Minimalist zero-waste tailoring honoring indigenous pashmina and unbleached silk.',
      biography: 'Aarav designs gender-neutral luxury outerwear, emphasizing raw fiber tactile textures and clean monochromatic geometries.',
      design_philosophy: 'Silence in form allows the master weaver’s individual handstroke to speak at full volume.',
      specialization: 'Minimalist Luxury Outerwear',
      profile_media_id: desMedia2,
      featured: true,
      status: 'PUBLISHED',
    },
    {
      id: des3Id,
      slug: 'meera-nambiar',
      name: 'Meera Nambiar',
      location: 'Bengaluru, Karnataka',
      short_description: 'Textile archivist recreating temple wall friezes into contemporary ceremonial garments.',
      biography: 'Meera spends months in temple archives deciphering 12th-century mythological relief carvings and translating them into jacquard-free pit loom punch cards.',
      design_philosophy: 'Textile as a sacred chronicle of civilization and human endurance.',
      specialization: 'Heritage Bridal & Ceremonial Wear',
      profile_media_id: desMedia3,
      featured: false,
      status: 'PUBLISHED',
    },
  ]);

  // 5. Create 20 Products (Linked to Weavers, Categories, Designers)
  console.log('Creating 20 Artisanal Products with Images and Variants...');

  const rawProducts = [
    {
      name: 'Varanasi Royal Shikargah Kadwa Silk Saree',
      slug: 'varanasi-royal-shikargah-kadwa-silk-saree',
      sku: 'WN-BN-001',
      category_id: cat1Id,
      weaver_id: weaver1Id,
      designer_id: des1Id,
      craft: 'Kadwa Brocade Handloom',
      price: '2450.00',
      currency_code: 'USD',
      availability: true,
      featured: true,
      status: 'PUBLISHED' as const,
      short_description: 'Hand-woven pure Katan silk saree depicting historic hunting scenes woven with 24k gold electroplated silver zari.',
      description: 'Woven over 90 consecutive days by Ustad Bashir Ahmed on an authentic traditional pit loom. Each motif is individually carved into the supplementary weft using the ancient Kadwa technique, leaving zero loose threads on the reverse side.',
      img: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=80',
      variants: [
        { sku: 'WN-BN-001-RG', attrs: { color: 'Royal Garnet', zari: 'Antique Gold Zari' }, price: '2450.00', stock: 2 },
        { sku: 'WN-BN-001-OB', attrs: { color: 'Obsidian Black', zari: 'Silver Resham' }, price: '2600.00', stock: 1 },
      ],
    },
    {
      name: 'Changthangi Pashmina Sozni Needlework Stole',
      slug: 'changthangi-pashmina-sozni-needlework-stole',
      sku: 'WN-PS-002',
      category_id: cat2Id,
      weaver_id: weaver2Id,
      designer_id: des2Id,
      craft: 'Sozni Needlework Handloom',
      price: '1850.00',
      currency_code: 'USD',
      availability: true,
      featured: true,
      status: 'PUBLISHED' as const,
      short_description: 'Pure 12-micron Changthangi cashmere hand-embroidered with micro-floral paisley patterns.',
      description: 'Sourced from the Ladakh highlands and hand-spun by master women artisans before being woven on a wooden handloom. Master Ghulam Rasool spent over 300 hours rendering intricate Sozni embroidery along the perimeter.',
      img: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=1200&q=80',
      variants: [
        { sku: 'WN-PS-002-NAT', attrs: { shade: 'Natural Cashmere Ivory', length: '200cm x 70cm' }, price: '1850.00', stock: 3 },
        { sku: 'WN-PS-002-BLK', attrs: { shade: 'Charcoal Black', length: '200cm x 70cm' }, price: '1900.00', stock: 2 },
      ],
    },
    {
      name: 'Kanjeevaram Temple Korvai Silk Draped Saree',
      slug: 'kanjeevaram-temple-korvai-silk-draped-saree',
      sku: 'WN-KJ-003',
      category_id: cat5Id,
      weaver_id: weaver3Id,
      designer_id: des3Id,
      craft: 'Korvai Interlocked Weaving',
      price: '2100.00',
      currency_code: 'USD',
      availability: true,
      featured: true,
      status: 'PUBLISHED' as const,
      short_description: 'Double-warp mulberry silk with structural pyramid temple borders interlocked by two synchronized artisans.',
      description: 'A masterpiece from Kanchipuram featuring petu zari detailing and heavy solid border interlocks. The heavy contrast pallu is joined seamlessly with petni technique.',
      img: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1200&q=80',
      variants: [
        { sku: 'WN-KJ-003-CR', attrs: { color: 'Crimson Vermilion', border: 'Gilded Gold' }, price: '2100.00', stock: 4 },
        { sku: 'WN-KJ-003-EM', attrs: { color: 'Emerald Forest', border: 'Temple Ochre' }, price: '2150.00', stock: 2 },
      ],
    },
    {
      name: 'Chanderi Gold Bootti Gossamer Organza Dupatta',
      slug: 'chanderi-gold-bootti-gossamer-organza-dupatta',
      sku: 'WN-CH-004',
      category_id: cat3Id,
      weaver_id: weaver1Id,
      designer_id: des1Id,
      craft: 'Chanderi Handloom',
      price: '780.00',
      currency_code: 'USD',
      availability: true,
      featured: true,
      status: 'PUBLISHED' as const,
      short_description: 'Airy, feather-light silk organza embellished with floating coin motifs woven in pure silver zari.',
      description: 'Chanderi’s legendary sheer texture is achieved by degummed silk warps and ultra-fine hand-twisted cotton wefts, giving it an ethereal luminous sheen.',
      img: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Dhakai Jamdani Floating Geometry Muslin Wrap',
      slug: 'dhakai-jamdani-floating-geometry-muslin-wrap',
      sku: 'WN-JM-005',
      category_id: cat4Id,
      weaver_id: weaver2Id,
      designer_id: des2Id,
      craft: 'Discontinuous Weft Jamdani',
      price: '1350.00',
      currency_code: 'USD',
      availability: true,
      featured: true,
      status: 'PUBLISHED' as const,
      short_description: 'Zero-count organic cotton muslin featuring hand-laid geometric floating patterns.',
      description: 'Recognized by UNESCO as Intangible Cultural Heritage. The design is constructed directly from memory with bamboo needles during the weaving process.',
      img: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Varanasi Midnight Jangla Brocade Cape Coat',
      slug: 'varanasi-midnight-jangla-brocade-cape-coat',
      sku: 'WN-BN-006',
      category_id: cat1Id,
      weaver_id: weaver1Id,
      designer_id: des1Id,
      craft: 'Jangla Silk Handloom',
      price: '3200.00',
      currency_code: 'USD',
      availability: true,
      featured: true,
      status: 'PUBLISHED' as const,
      short_description: 'Architectural evening cape jacket tailored from heavy Varanasi flora scrollwork brocade.',
      description: 'Collaborative piece between Tarunika Sen and Ustad Bashir. Cut with razor-sharp lapels and lined with handwoven raw silk.',
      img: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Kashmir Nomadic Twill Pashmina Shawl',
      slug: 'kashmir-nomadic-twill-pashmina-shawl',
      sku: 'WN-PS-007',
      category_id: cat2Id,
      weaver_id: weaver2Id,
      designer_id: null,
      craft: 'Diamond Chashm-e-Bulbul Weave',
      price: '1200.00',
      currency_code: 'USD',
      availability: true,
      featured: false,
      status: 'PUBLISHED' as const,
      short_description: 'Traditional diamond-eye twill weave using natural unbleached grey and fawn mountain cashmere.',
      description: 'The ancient "Eye of the Nightingale" weave provides unparalleled insulation and lightness. Completely chemical-free and water-washed in Dal Lake spring waters.',
      img: 'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Kanjeevaram Gold Tissue Royal Sherwani Fabric',
      slug: 'kanjeevaram-gold-tissue-royal-sherwani-fabric',
      sku: 'WN-KJ-008',
      category_id: cat5Id,
      weaver_id: weaver3Id,
      designer_id: des3Id,
      craft: 'Tissue Zari Weft',
      price: '1950.00',
      currency_code: 'USD',
      availability: true,
      featured: false,
      status: 'PUBLISHED' as const,
      short_description: 'Rare full-metallic tissue weave incorporating real gilded silver warp for ceremonial couture.',
      description: 'Woven millimeter by millimeter with genuine metal thread, providing a liquid metallic drape favored for royal durbars and heirloom garments.',
      img: 'https://images.unsplash.com/photo-1518049362265-d5b2a6467637?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Chanderi Monochrome Linear Tunic Fabric',
      slug: 'chanderi-monochrome-linear-tunic-fabric',
      sku: 'WN-CH-009',
      category_id: cat3Id,
      weaver_id: weaver1Id,
      designer_id: des2Id,
      craft: 'Fine Reed Handloom',
      price: '640.00',
      currency_code: 'USD',
      availability: true,
      featured: false,
      status: 'PUBLISHED' as const,
      short_description: 'High-contrast black and raw ecru striped handloom textile with subtle selvedge definition.',
      description: 'Modern graphic expression of Central Indian handloom techniques designed by Aarav Singhania with zero synthetic dyes.',
      img: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Varanasi Minakari Kadwa Silk Scarf',
      slug: 'varanasi-minakari-kadwa-silk-scarf',
      sku: 'WN-BN-010',
      category_id: cat1Id,
      weaver_id: weaver1Id,
      designer_id: null,
      craft: 'Kadwa Minakari',
      price: '920.00',
      currency_code: 'USD',
      availability: true,
      featured: false,
      status: 'PUBLISHED' as const,
      short_description: 'Multi-colored silk resham threads woven into gilded floral motifs mimicking royal enameling.',
      description: 'The Minakari technique introduces up to 7 distinctive colors of spun silk into the gold ground, recreating royal jewelry aesthetics.',
      img: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Kashmir Walnut-Dyed Pashmina Poncho',
      slug: 'kashmir-walnut-dyed-pashmina-poncho',
      sku: 'WN-PS-011',
      category_id: cat2Id,
      weaver_id: weaver2Id,
      designer_id: des2Id,
      craft: 'Wild Botanical Dye Weave',
      price: '1450.00',
      currency_code: 'USD',
      availability: true,
      featured: false,
      status: 'PUBLISHED' as const,
      short_description: 'Deep earthy umber hues extracted from indigenous Himalayan walnut rinds and cold-woven.',
      description: 'A zero-chemical artisanal garment with asymmetrical raw fringe edges and architectural drape.',
      img: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Kanjeevaram Checks (Koorai Koorai) Handloom',
      slug: 'kanjeevaram-checks-koorai-koorai-handloom',
      sku: 'WN-KJ-012',
      category_id: cat5Id,
      weaver_id: weaver3Id,
      designer_id: null,
      craft: 'Muthu Kattam Grid Weave',
      price: '1680.00',
      currency_code: 'USD',
      availability: true,
      featured: false,
      status: 'PUBLISHED' as const,
      short_description: 'Historic pearl check pattern (Muthu Kattam) in black, off-white, and antique gold.',
      description: 'The micro-grid is woven with precision counting of warp threads, symbolizing harmony and precision in Tamil iconography.',
      img: 'https://images.unsplash.com/photo-1549439602-43ebca2327af?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Chanderi Indigo Dabu Printed Sheer Silk',
      slug: 'chanderi-indigo-dabu-printed-sheer-silk',
      sku: 'WN-CH-013',
      category_id: cat3Id,
      weaver_id: weaver1Id,
      designer_id: des1Id,
      craft: 'Mud-Resist Hand Dyeing',
      price: '890.00',
      currency_code: 'USD',
      availability: true,
      featured: false,
      status: 'PUBLISHED' as const,
      short_description: 'Handloom gossamer silk patterned using mud-resist Dabu paste and fermented organic indigo vats.',
      description: 'Combines delicate Chanderi weaving with traditional mud block printing for complex crinkled texture.',
      img: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Jamdani Geometric Chevron Evening Stole',
      slug: 'jamdani-geometric-chevron-evening-stole',
      sku: 'WN-JM-014',
      category_id: cat4Id,
      weaver_id: weaver2Id,
      designer_id: des2Id,
      craft: 'Brocaded Muslin Weave',
      price: '1100.00',
      currency_code: 'USD',
      availability: true,
      featured: false,
      status: 'PUBLISHED' as const,
      short_description: 'Monochromatic sharp chevron stripes woven with dense black cotton thread on sheer charcoal ground.',
      description: 'Modernist take on traditional Bengal jamdani, offering high contrast and fluid texture.',
      img: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Varanasi Raktambari Heritage Bridal Saree',
      slug: 'varanasi-raktambari-heritage-bridal-saree',
      sku: 'WN-BN-015',
      category_id: cat1Id,
      weaver_id: weaver1Id,
      designer_id: des3Id,
      craft: 'Deep Madder Kadwa Weave',
      price: '3800.00',
      currency_code: 'USD',
      availability: true,
      featured: true,
      status: 'PUBLISHED' as const,
      short_description: 'Museum-caliber bridal silk dyed with wild madder root and finished with heavy gold jal pallu.',
      description: 'Commissioned under the curation of Meera Nambiar and executed by Ustad Bashir over 110 days.',
      img: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1200&q=80',
    },
    // 5 DRAFT products for validation & admin test workflows
    {
      name: 'Experimental Wild Tussar Silk Trench Draft',
      slug: 'experimental-wild-tussar-silk-trench-draft',
      sku: 'WN-DR-016',
      category_id: cat1Id,
      weaver_id: weaver1Id,
      designer_id: des1Id,
      craft: 'Wild Tussar Handloom',
      price: '1500.00',
      currency_code: 'USD',
      availability: true,
      featured: false,
      status: 'DRAFT' as const,
      short_description: 'Work-in-progress organic textured trench coat.',
      description: 'Sample testing in progress.',
      img: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Loom-State Raw Eri Peace Silk Shawl Draft',
      slug: 'loom-state-raw-eri-peace-silk-shawl-draft',
      sku: 'WN-DR-017',
      category_id: cat2Id,
      weaver_id: weaver2Id,
      designer_id: null,
      craft: 'Ahimsa Peace Silk',
      price: '750.00',
      currency_code: 'USD',
      availability: false,
      featured: false,
      status: 'DRAFT' as const,
      short_description: 'Draft unbleached organic shawl awaiting certification.',
      description: 'Spinning trials underway.',
      img: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Varanasi Metallic Mesh Prototype',
      slug: 'varanasi-metallic-mesh-prototype',
      sku: 'WN-DR-018',
      category_id: cat1Id,
      weaver_id: weaver1Id,
      designer_id: des2Id,
      craft: 'Fine Wire Weaving',
      price: '2800.00',
      currency_code: 'USD',
      availability: true,
      featured: false,
      status: 'DRAFT' as const,
      short_description: 'Experimental handwoven silver lattice prototype.',
      description: 'Loom tension calibration stage.',
      img: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Kanjeevaram Architectural Bolero Draft',
      slug: 'kanjeevaram-architectural-bolero-draft',
      sku: 'WN-DR-019',
      category_id: cat5Id,
      weaver_id: weaver3Id,
      designer_id: des1Id,
      craft: 'Heavy Silk Jacquard',
      price: '1900.00',
      currency_code: 'USD',
      availability: false,
      featured: false,
      status: 'DRAFT' as const,
      short_description: 'Cropped evening bolero draft with sculpted shoulders.',
      description: 'First fitting prototype.',
      img: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1200&q=80',
    },
    {
      name: 'Fine Khadi Hand-Spun Ceremonial Drape',
      slug: 'fine-khadi-hand-spun-ceremonial-drape',
      sku: 'WN-DR-020',
      category_id: cat4Id,
      weaver_id: weaver2Id,
      designer_id: null,
      craft: '500-Count Ultra Khadi',
      price: '1250.00',
      currency_code: 'USD',
      availability: true,
      featured: false,
      status: 'DRAFT' as const,
      short_description: 'Rare heritage hand-spun yarn trial.',
      description: 'Under review by master artisan council.',
      img: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=1200&q=80',
    },
  ];

  for (const item of rawProducts) {
    const prodId = uuidv4();
    await db.insert(products).values({
      id: prodId,
      slug: item.slug,
      sku: item.sku,
      name: item.name,
      short_description: item.short_description,
      description: item.description,
      category_id: item.category_id,
      craft: item.craft,
      price: item.price,
      currency_code: item.currency_code,
      availability: item.availability,
      weaver_id: item.weaver_id,
      designer_id: item.designer_id,
      featured: item.featured,
      status: item.status,
    });

    // Primary image
    const mediaId = await createMedia(item.img, item.name);
    await db.insert(productImages).values({
      id: uuidv4(),
      product_id: prodId,
      media_id: mediaId,
      sort_order: 0,
      is_primary: true,
    });

    // Optional secondary image
    const secondaryMediaId = await createMedia('https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=1200&q=80', `${item.name} Detail`);
    await db.insert(productImages).values({
      id: uuidv4(),
      product_id: prodId,
      media_id: secondaryMediaId,
      sort_order: 1,
      is_primary: false,
    });

    // If variants exist, insert them
    if (item.variants) {
      for (const variant of item.variants) {
        await db.insert(productVariants).values({
          id: uuidv4(),
          product_id: prodId,
          sku: variant.sku,
          attributes_json: variant.attrs,
          price_override: variant.price,
          available: true,
          stock_qty: variant.stock,
        });
      }
    }
  }

  console.log('--- Database Seed Finished Successfully! ---');
  console.log('Created:');
  console.log(' - 1 Admin User (admin@weaversnation.com / AdminPass123!)');
  console.log(' - 5 Active Categories');
  console.log(' - 5 Weavers (3 Published, 2 Draft)');
  console.log(' - 3 Designers');
  console.log(' - 20 Products (15 Published with Variants & Images, 5 Draft)');
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});

