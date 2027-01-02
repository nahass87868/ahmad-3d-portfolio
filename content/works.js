/*
 * The project list: the single source of truth for the grid, the index, the project pages, the share-card pages and the no-JS list.
 * Edit projects here. The images, videos and thumbnails are file names inside images/ and videos/ (without the extension for images).
 * A classic script (not a module) on purpose: it must exist before script.js runs.
 */
window.__WORKS__ = [
  {
    slug: 'realistic-ice',
    title: 'Realistic Ice Render',
    category: 'Product Visualization',
    year: '2026',
    thumb: 'realistic-ice-image-thumb',
    thumbSize: [1024, 576], // pixel size of the thumbnail: the card takes this shape
    images: ['realistic-ice-image-1', 'realistic-ice-image-2'],
    videos: [],
    description:
      'A realistic ice-focused 3D study built around materials, lighting, transparency, and detailed surface realism.',
    details:
      'A material and lighting study focused on believable ice, refraction, highlights, and controlled studio presentation.',
    tools: ['Blender', 'Cycles', 'Materials', 'Lighting'],
    breakdown: [2560, 1440], // wire/clay/final trio in images/projects-breakdown/realistic-ice-image-wire|clay|final.webp; value = pixel size (box ratio)
  },
  {
    slug: 'soap-animation',
    title: 'Soap Animation',
    category: 'Product Visualization',
    year: '2026',
    thumb: 'soap-image-thumb',
    thumbSize: [432, 768], // pixel size of the thumbnail: the card takes this shape
    images: ['soap-image-1', 'soap-image-2', 'soap-image-3', 'soap-image-4'],
    videos: ['soap-animation'],
    description: 'Glossy surfaces and rich material realism.',
    details:
      'A product animation focused on aloe vera soap, material response, lighting, camera movement, and compositing.',
    tools: ['Blender', 'Cycles', 'Compositing'],
    accent: ['#bdc657', '#686f25'], // panel accent [dark, light]
  },
  {
    slug: 'yerba-mate-animation',
    title: 'Yerba Mate Animation',
    category: 'Product Visualization',
    year: '2026',
    thumb: 'yerba-mate-image-thumb',
    thumbSize: [768, 768], // pixel size of the thumbnail: the card takes this shape
    images: ['yerba-mate-image-1', 'yerba-mate-image-2'],
    videos: ['yerba-mate-animation'],
    description: 'Refreshing beverage hero shot with condensation and motion.',
    details: 'Product-focused beverage visualization with emphasis on materials, condensation, lighting, and motion.',
    tools: ['Blender', 'Cycles', 'Product Visualization'],
    accent: ['#c1865c', '#945e38'], // panel accent [dark, light]
    breakdown: [2048, 2048], // wire/clay/final trio in images/projects-breakdown/yerba-mate-animation-image-wire|clay|final.webp; value = pixel size (box ratio)
    model: 'yerba-mate', // 3D model for the project panel turntable: models/yerba-mate.glb, built from source/yerba-mate.glb by tools/build-turntable-models.py
  },
  {
    slug: 'asus-product-animation',
    title: 'Asus Product Animation',
    category: 'Product Visualization',
    year: '2026',
    thumb: 'asus-product-animation-thumb',
    thumbSize: [1024, 576], // pixel size of the thumbnail: the card takes this shape
    images: ['asus-image'],
    videos: ['asus-animation'],
    description: 'A clean product-focused 3D presentation.',
    details: 'Product modeling, materials, lighting, camera work, and animation.',
    tools: ['Blender', 'Product Visualization', 'Motion'],
  },
  {
    slug: 'realistic-water-glass',
    title: 'Realistic Water Glass Render',
    category: 'Product Visualization',
    year: '2026',
    thumb: 'real-water-glass-image-thumb',
    thumbSize: [576, 768], // pixel size of the thumbnail: the card takes this shape
    images: ['real-water-glass-image-1', 'real-water-glass-image-2'],
    videos: [],
    description: 'A realistic study of transparent glass and water.',
    details: 'Focused on believable transparency, refraction, liquid shading, lighting, and studio composition.',
    tools: ['Blender', 'Cycles', 'Materials', 'Lighting'],
    accent: ['#c1865c', '#945e38'], // panel accent [dark, light]
  },
  {
    slug: 'smartwatch-animation',
    title: 'Smartwatch Animation',
    category: 'Product Visualization',
    year: '2026',
    thumb: 'smartwatch-animation-thumb',
    thumbSize: [1024, 576], // pixel size of the thumbnail: the card takes this shape
    images: ['smart-watch-image'],
    videos: ['watch-animation'],
    description: 'Macro product showcase with crisp studio lighting.',
    details:
      'A close-up product animation emphasizing clean forms, controlled lighting, materials, and camera movement.',
    tools: ['Blender', 'Product Visualization', 'Motion'],
    accent: ['#6079c3', '#415baa'], // panel accent [dark, light]
  },
  {
    slug: 'nike-shoe-modeling',
    title: 'Nike Shoe Modeling',
    category: '3D Modeling',
    year: '2026',
    thumb: 'nike-shoe-image-thumb',
    thumbSize: [1024, 576], // pixel size of the thumbnail: the card takes this shape
    images: [
      'nike-shoe-image-1',
      'nike-shoe-image-2',
      'nike-shoe-image-3',
      'nike-shoe-image-4',
      'nike-shoe-image-5',
      'nike-shoe-image-6',
    ],
    videos: [],
    description: 'Detailed footwear modeling and presentation.',
    details: 'A modeling study focused on shape, construction, materials, and product presentation.',
    tools: ['Blender', 'Hard Surface', 'Product Modeling'],
    model: 'nike-shoe', // 3D model for the project panel turntable: models/nike-shoe.glb, built from source/nike-shoe.glb by tools/build-turntable-models.py
  },
  {
    slug: 'real-estate-exhibition-booth',
    title: 'Real Estate Exhibition Booth',
    category: 'Interior design & architecture',
    year: '2026',
    thumb: 'boooth-02-image-thumb',
    thumbSize: [1024, 576], // pixel size of the thumbnail: the card takes this shape
    images: [
      'boooth-02-image-01',
      'boooth-02-image-02',
      'boooth-02-image-03',
      'boooth-02-image-04',
      'boooth-02-image-05',
      'boooth-02-image-06',
      'boooth-02-image-07',
      'boooth-02-image-08',
    ],
    videos: [],
    description:
      'A showroom booth concept for a residential development, built around a scale model on a lit marble plinth.',
    details:
      'A black steel frame carries a wood slat roof with integrated LED strips. The layout includes a marble-and-wood reception desk, a lounge with a wooden sofa set, wall panels showing building elevations, and a glass-enclosed meeting room. Warm wood, stone and concealed lighting tie the space together. Modeled and rendered in Blender 5.2 LTS with Cycles.',
    tools: ['Blender', 'Cycles', 'Interior Design', 'Lighting'],
    accent: ['#ca8554', '#9c5d30'], // panel accent [dark, light]
    breakdown: [2560, 1440], // wire/clay/final trio in images/projects-breakdown/real-estate-exhibition-booth-image-wire|clay|final.webp; value = pixel size (box ratio)
  },
  {
    slug: 'interior-room-design',
    title: 'Interior Room Design',
    category: 'Interior design & architecture',
    year: '2026',
    thumb: 'interior-image-thumb',
    thumbSize: [1024, 576], // pixel size of the thumbnail: the card takes this shape
    images: ['interior-image-1', 'interior-image-2'],
    videos: [],
    description: 'Concrete & Comfort — an interior scene focused on atmosphere and composition.',
    details:
      'Interior environment work with attention to materials, lighting, composition, and realistic scene presentation.',
    tools: ['Blender', 'Cycles', 'Environment Design', 'Lighting'],
    accent: ['#c1865c', '#945e38'], // panel accent [dark, light]
  },
  {
    slug: 'booth-design',
    title: 'Booth Design',
    category: 'Interior design & architecture',
    year: '2026',
    thumb: 'booth-01-image-thumb',
    thumbSize: [1024, 576], // pixel size of the thumbnail: the card takes this shape
    images: [
      'booth-01-image-01',
      'booth-01-image-02',
      'booth-01-image-03',
      'booth-01-image-04',
      'booth-01-image-05',
      'booth-01-image-06',
      'booth-01-image-07',
      'booth-01-image-08',
      'booth-01-image-09',
    ],
    videos: [],
    description: 'A modern exhibition booth design with a warm wooden touch and a luxury feel.',
    details:
      'A booth design modeled and rendered in Blender using Cycles, focused on modern architectural form, warm wood materials, lighting, and premium presentation.',
    tools: ['Blender', 'Cycles', 'Interior Design', 'Lighting'],
    accent: ['#cd8551', '#9a5a2d'], // panel accent [dark, light]
  },
  {
    slug: '2026-modes-looks',
    title: '2026 Modes & Looks',
    category: '3D Art',
    year: '2026',
    thumb: '2026-looks-thumb',
    thumbSize: [921, 768], // pixel size of the thumbnail: the card takes this shape
    images: ['2026-looks', '2026-look-1', '2026-look-2', '2026-look-3', '2026-look-4', '2026-look-5', '2026-look-6'],
    videos: [],
    description: 'A visual exploration of different 3D moods, forms, and looks.',
    details: 'An experimental collection exploring visual direction, lighting, materials, composition, and style.',
    tools: ['Blender', 'Lighting', 'Materials', 'Look Development'],
    accent: ['#ce8450', '#9b5a2c'], // panel accent [dark, light]
  },
  {
    slug: 'folder-inflation',
    title: 'Folder Inflation',
    category: 'Simulation',
    year: '2026',
    thumb: 'folder-image-thumb',
    thumbSize: [768, 768], // pixel size of the thumbnail: the card takes this shape
    images: ['folder-image-1', 'folder-image-2'],
    videos: ['folder-animation-1', 'folder-animation-2'],
    description: 'A Windows folder icon transformed through soft-body and smoke effects.',
    details:
      'A procedural-style experiment combining soft body deformation, procedural shading, and volumetric smoke.',
    tools: ['Blender', 'Soft Body', 'Smoke', 'Procedural Shading'],
    accent: ['#df9c3f', '#946119'], // panel accent [dark, light]
    breakdown: [2048, 2048], // wire/clay/final trio in images/projects-breakdown/folder-inflation-image-wire|clay|final.webp; value = pixel size (box ratio)
  },
  {
    slug: 'vellum-simulation',
    title: 'Vellum Simulation',
    category: 'Simulation',
    year: '2026',
    thumb: 'vellum-image-thumb',
    thumbSize: [432, 768], // pixel size of the thumbnail: the card takes this shape
    images: ['vellum-image'],
    videos: ['vellum-animation-1', 'vellum-animation-2'],
    description: 'A procedural growth-style simulation study.',
    details: 'A Houdini-inspired simulation experiment recreated with Blender techniques and procedural control.',
    tools: ['Blender', 'Geometry Nodes', 'Simulation', 'Procedural'],
    accent: ['#4f99cf', '#2c70a0'], // panel accent [dark, light]
    breakdown: [1080, 1920], // wire/clay/final trio in images/projects-breakdown/vellum-simulation-image-wire|clay|final.webp; value = pixel size (box ratio)
  },
  {
    slug: 'date-cookies-animation',
    title: 'Date Cookies Animation',
    category: 'Product Visualization',
    year: '2026',
    thumb: 'dates-cookie-image-thumb',
    thumbSize: [1024, 576], // pixel size of the thumbnail: the card takes this shape
    images: ['dates-cookie-image'],
    videos: ['dates-cookie-animation-1', 'dates-cookie-animation-2'],
    description: 'Food-focused product animation with controlled lighting and presentation.',
    details: 'A product visualization study focused on food form, materials, lighting, and camera movement.',
    tools: ['Blender', 'Cycles', 'Product Animation'],
    accent: ['#da8244', '#a25620'], // panel accent [dark, light]
    breakdown: [2560, 1440], // wire/clay/final trio in images/projects-breakdown/date-cookies-animation-image-wire|clay|final.webp; value = pixel size (box ratio)
    model: 'date-cookies', // 3D model for the project panel turntable: models/date-cookies.glb, built from source/date-cookies.glb by tools/build-turntable-models.py
  },
  {
    slug: 'blue-mall-logo-animation',
    title: 'Blue Mall Logo Animation',
    category: 'Motion Design',
    year: '2026',
    thumb: 'blue-mall-image-thumb',
    thumbSize: [768, 768], // pixel size of the thumbnail: the card takes this shape
    images: ['blue-mall-image'],
    videos: ['blue-mall-animation'],
    description: 'A premium 3D logo animation built around glass, light, and motion.',
    details:
      'Exploration of glass shaders, material alpha animation, camera movement, keyframes, and textured lighting.',
    tools: ['Blender', 'Logo Animation', 'Glass Shaders', 'Lighting'],
    accent: ['#2f7fee', '#1265d9'], // panel accent [dark, light]
  },
  {
    slug: 'youth-affairs-logo-animation',
    title: 'Youth Affairs Logo Animation',
    category: 'Motion Design',
    year: '2026',
    thumb: 'youth-affairs-image-thumb',
    thumbSize: [768, 768], // pixel size of the thumbnail: the card takes this shape
    images: ['youth-affairs-image-1', 'youth-affairs-image-2', 'youth-affairs-image-3'],
    videos: ['youth-affairs-animation'],
    description: '3D logo animation with final renders and making-of material.',
    details: 'A logo motion project developed through modeling, materials, lighting, animation, and final rendering.',
    tools: ['Blender', 'Logo Animation', 'Motion Design'],
    accent: ['#44b4d9', '#1d7490'], // panel accent [dark, light]
    model: 'youth-affairs', // 3D model for the project panel turntable: models/youth-affairs.glb, built from source/youth-affairs.glb by tools/build-turntable-models.py
  },
];
