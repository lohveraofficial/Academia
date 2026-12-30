import type {
  Discipline,
  GrammarUnitItem,
  ITUnitItem,
  LanguageLitItem,
  MathsChapterItem,
  SubjectKey,
  SubtopicItem,
  TabId,
  WritingFormatItem,
} from '../types/academia';

// Helper to construct atomic subtopic lists cleanly
function makeChapterSubtopics(
  subject: 'Science' | 'SST',
  discipline: Discipline,
  chapterNumber: number,
  chapterTitle: string,
  prefix: string,
  topics: Array<[string, string]>
): SubtopicItem[] {
  return topics.map(([title, ncertFocus], idx) => ({
    id: `${prefix}-${String(idx + 1).padStart(2, '0')}`,
    subject,
    discipline,
    chapterNumber,
    chapterTitle,
    title,
    ncertFocus,
  }));
}

// ============================================================================
// SCIENCE (CODE 086) — 13 CHAPTERS (~100 ATOMIC SUBTOPICS)
// ============================================================================
export const SCIENCE_SUBTOPICS: SubtopicItem[] = [
  // Ch 1: Chemical Reactions and Equations
  ...makeChapterSubtopics('Science', 'Chemistry', 1, 'Chemical Reactions and Equations', 'sci-ch1', [
    ['Writing & Balancing Chemical Equations', 'Law of conservation of mass, skeletal vs balanced equations, state symbols (s, l, g, aq)'],
    ['Combination & Exothermic Reactions', 'CaO + H2O slaking of lime, respiration as exothermic, burning of coal & natural gas'],
    ['Decomposition Reactions (Thermal, Electrolytic, Photolytic)', 'FeSO4 heating, Pb(NO3)2 brown fumes NO2, electrolysis of water (2:1 H2:O2), AgCl/AgBr photolysis'],
    ['Displacement & Double Displacement Reactions', 'Fe + CuSO4 colour change, Na2SO4 + BaCl2 white BaSO4 precipitate, reactivity order'],
    ['Redox Reactions (Oxidation & Reduction)', 'Addition/removal of O2/H2, oxidising & reducing agents (CuO + H2, MnO2 + HCl)'],
    ['Corrosion & Rancidity in Daily Life', 'Rusting of iron, black coating on Ag, green coating on Cu, antioxidants & N2 flushing'],
  ]),

  // Ch 2: Acids, Bases and Salts
  ...makeChapterSubtopics('Science', 'Chemistry', 2, 'Acids, Bases and Salts', 'sci-ch2', [
    ['Acid-Base Indicators & Olfactory Indicators', 'Litmus, phenolphthalein, methyl orange, turmeric, vanilla/onion/clove oil behaviour'],
    ['Reactions of Acids & Bases with Metals & Carbonates', 'H2 pop test, Zn + NaOH sodium zincate, CO2 limewater milky & excess CO2 soluble Ca(HCO3)2'],
    ['Neutralisation & Metallic / Non-Metallic Oxides', 'Basic nature of metal oxides, acidic nature of non-metal oxides, dilution of conc. acid'],
    ['Ionisation in Aqueous Solution & pH Scale', 'H3O+ hydronium ions, dry HCl vs wet litmus, universal indicator, pH 0–14'],
    ['Importance of pH in Everyday Life', 'Soil pH, tooth decay (<5.5), digestive HCl & antacids (Mg(OH)2), bee/nettle methanoic acid'],
    ['Chlor-Alkali Process & Bleaching Powder', 'Brine electrolysis products (Cl2 anode, H2 cathode, NaOH), Ca(OH)2 + Cl2 -> CaOCl2'],
    ['Baking Soda, Washing Soda & Plaster of Paris', 'NaHCO3 thermal decomposition, Na2CO3.10H2O water of crystallisation, CaSO4.1/2H2O setting to gypsum'],
  ]),

  // Ch 3: Metals and Non-Metals
  ...makeChapterSubtopics('Science', 'Chemistry', 3, 'Metals and Non-Metals', 'sci-ch3', [
    ['Physical Properties & Key Exceptions', 'Hg liquid metal, Ga/Cs low m.p., I2 lustrous non-metal, graphite conductor, diamond hardness, Na/K soft'],
    ['Chemical Reactions of Metals with O2, H2O & Acids', 'Amphoteric oxides (Al2O3, ZnO), K/Na/Ca/Mg/Fe/Al water reactivity, HNO3 oxidising nature (except Mg/Mn)'],
    ['Reactivity Series & Aqua Regia', 'Displacement feasibility, 3:1 conc. HCl : conc. HNO3 dissolving Au/Pt'],
    ['Ionic Bonding & Properties of Ionic Compounds', 'Electron-dot structures (NaCl, MgCl2), electrostatic attraction, high m.p., molten/aqueous conductivity'],
    ['Metallurgy: Concentration, Roasting & Calcination', 'Low/medium/high reactivity extraction, sulphide roasting vs carbonate calcination, thermite Fe2O3 + Al'],
    ['Electrolytic Refining of Metals', 'Impure Cu anode, pure Cu cathode, acidified CuSO4 electrolyte, anode mud'],
    ['Corrosion Prevention & Alloys', 'Galvanisation, anodising, brass/bronze/solder/stainless steel/amalgam compositions'],
  ]),

  // Ch 4: Carbon and its Compounds
  ...makeChapterSubtopics('Science', 'Chemistry', 4, 'Carbon and its Compounds', 'sci-ch4', [
    ['Covalent Bonding & Versatile Nature of Carbon', 'Tetravalency, catenation, why C cannot form C4+ or C4-, allotropes (diamond, graphite, C-60)'],
    ['Saturated & Unsaturated Hydrocarbons + Structural Isomers', 'Alkanes/alkenes/alkynes general formulas, electron-dot of C2H6/C2H4/C2H2/CO2/S8, butane isomers'],
    ['Homologous Series & Functional Groups', '-OH, -CHO, >C=O, -COOH, -X, CH2 / 14u gradation in physical vs chemical properties'],
    ['IUPAC Nomenclature of Carbon Compounds', 'Prefix/suffix rules for haloalkanes, alcohols, aldehydes, ketones, carboxylic acids'],
    ['Combustion, Oxidation, Addition & Substitution Reactions', 'Sooty vs clean flame, alkaline KMnO4 oxidation, Ni-catalysed hydrogenation of oils, CH4 + Cl2 sunlight'],
    ['Properties & Reactions of Ethanol & Ethanoic Acid', 'Na reaction, hot conc. H2SO4 dehydration to ethene, esterification & saponification, NaHCO3 effervescence'],
    ['Soaps, Detergents & Micelle Formation', 'Hydrophilic ionic head, hydrophobic tail, micelle emulsification, scum in hard water (Ca2+/Mg2+)'],
  ]),

  // Ch 5: Life Processes
  ...makeChapterSubtopics('Science', 'Biology', 5, 'Life Processes', 'sci-ch5', [
    ['Autotrophic Nutrition & Photosynthesis Mechanism', '6CO2 + 12H2O equation, 3 events of photosynthesis, desert CAM stomatal timing, guard cell regulation'],
    ['Heterotrophic Nutrition & Human Alimentary Canal', 'Amoeba pseudopodia, salivary amylase, HCl/pepsin/mucus, bile emulsification, trypsin/lipase, villi'],
    ['Aerobic vs Anaerobic Respiration Pathways', 'Glycolysis in cytoplasm (pyruvate), yeast ethanol, muscle lactic acid cramps, mitochondria 38 ATP'],
    ['Human Respiratory System & Gaseous Exchange', 'Rings of cartilage, alveoli surface area, haemoglobin affinity for O2 vs CO2 solubility'],
    ['Human Heart & Double Circulation', '4 chambers, pulmonary vs systemic circuits, valves, arteries vs veins vs capillaries, platelets & lymph'],
    ['Transportation in Plants (Xylem & Phloem)', 'Root pressure, transpirational pull, translocation of sucrose using ATP & osmotic pressure'],
    ['Excretion in Humans (Nephron) & Plants', 'Bowman’s capsule ultrafiltration, selective tubular reabsorption, haemodialysis, plant waste gums/resins'],
  ]),

  // Ch 6: Control and Coordination
  ...makeChapterSubtopics('Science', 'Biology', 6, 'Control and Coordination', 'sci-ch6', [
    ['Neuron Structure & Synapse Impulse Transmission', 'Dendrite -> cell body -> axon -> nerve ending, electrical-to-chemical neurotransmitter conversion'],
    ['Reflex Action & Reflex Arc', 'Receptor -> sensory neuron -> relay neuron (spinal cord) -> motor neuron -> effector'],
    ['Human Brain Structure & Functions', 'Forebrain (cerebrum thinking/memory), Midbrain, Hindbrain (cerebellum posture, pons, medulla involuntary)'],
    ['Tropic vs Nastic Movements in Plants', 'Phototropism, geotropism, hydrotropism, chemotropism (pollen tube), Mimosa pudica turgor change'],
    ['Plant Hormones (Phytohormones)', 'Auxin (shady side elongation), Gibberellins, Cytokinins (cell division), Abscisic acid (growth inhibitor)'],
    ['Animal Endocrine Glands & Feedback Mechanism', 'Adrenaline fight-or-flight, thyroxine/iodine goitre, growth hormone, insulin/diabetes feedback loop'],
  ]),

  // Ch 7: How do Organisms Reproduce?
  ...makeChapterSubtopics('Science', 'Biology', 7, 'How do Organisms Reproduce?', 'sci-ch7', [
    ['Importance of DNA Copying & Variation', 'Cell division fidelity, variations driving species survival across ecological niche changes'],
    ['Asexual Reproduction Modes', 'Binary/multiple fission (Amoeba, Leishmania, Plasmodium), fragmentation (Spirogyra), regeneration (Planaria), budding (Hydra/Yeast), spore formation (Rhizopus)'],
    ['Vegetative Propagation & Tissue Culture', 'Bryophyllum leaf buds, layering/grafting advantages, seedless crop propagation'],
    ['Sexual Reproduction in Flowering Plants', 'Unisexual vs bisexual flowers, self vs cross pollination, pollen tube to ovule, zygote/embryo/seed/fruit'],
    ['Human Male & Female Reproductive Systems', 'Testes (scrotum temperature), vas deferens, prostate/seminal vesicles, ovary, oviduct fertilisation, uterus'],
    ['Placenta, Menstruation & Reproductive Health', 'Placenta villi nutrient/waste exchange, menstrual cycle shedding, barrier/chemical/IUCD/surgical contraception & STDs'],
  ]),

  // Ch 8: Heredity
  ...makeChapterSubtopics('Science', 'Biology', 8, 'Heredity', 'sci-ch8', [
    ['Accumulation of Variation & Inherited Traits', 'Sexual vs asexual variation frequency, dominant vs recessive alleles'],
    ['Mendel’s Monohybrid Cross & Law of Segregation', 'TT x tt -> F1 Tt -> F2 3:1 phenotypic & 1:2:1 genotypic ratio'],
    ['Mendel’s Dihybrid Cross & Independent Assortment', 'RRYY x rryy -> F2 9:3:3:1 ratio showing independent inheritance of two traits'],
    ['How Traits Get Expressed (DNA -> Protein -> Enzyme)', 'Gene segment coding enzyme efficiency controlling plant hormone & height'],
    ['Sex Determination in Humans', '22 pairs autosomes + XX (female) / XY (male), 50% probability determined by paternal sperm chromosome'],
  ]),

  // Ch 9: Light — Reflection and Refraction
  ...makeChapterSubtopics('Science', 'Physics', 9, 'Light — Reflection and Refraction', 'sci-ch9', [
    ['Laws of Reflection & Spherical Mirror Terminology', 'Pole, centre of curvature, principal focus, R = 2f, concave vs convex apertures'],
    ['Ray Diagrams & Image Formation by Concave & Convex Mirrors', 'All 6 concave cases + 2 convex cases, real vs virtual, uses (headlights, shaving, rear-view)'],
    ['New Cartesian Sign Convention, Mirror Formula & Magnification', '1/v + 1/u = 1/f, m = h’/h = -v/u, sign interpretation for nature & size'],
    ['Refraction Through a Rectangular Glass Slab & Snell’s Law', 'sin i / sin r = constant, lateral displacement, absolute & relative refractive index n = c/v'],
    ['Ray Diagrams for Convex & Concave Lenses', 'All 6 convex cases + 2 concave cases, optical centre, 2F1/F1/F2/2F2'],
    ['Lens Formula, Magnification & Power of a Lens', '1/v - 1/u = 1/f, m = v/u, P = 1/f (in metres), Dioptre (D), power of lens combinations'],
  ]),

  // Ch 10: The Human Eye and the Colourful World
  ...makeChapterSubtopics('Science', 'Physics', 10, 'The Human Eye and the Colourful World', 'sci-ch10', [
    ['Human Eye Anatomy & Power of Accommodation', 'Cornea, iris, pupil, crystalline lens, ciliary muscles, retina, near point (25 cm) & far point (infinity)'],
    ['Defects of Vision & Ray-Diagram Corrections', 'Myopia (concave lens), Hypermetropia (convex lens), Presbyopia (bifocal), focal length numericals'],
    ['Refraction & Dispersion of White Light Through a Glass Prism', 'Angle of prism & deviation, VIBGYOR spectrum, Newton’s inverted prism recombination, rainbow formation'],
    ['Atmospheric Refraction Phenomena', 'Twinkling of stars vs non-twinkling planets, advanced sunrise & delayed sunset (2 min each)'],
    ['Scattering of Light & Tyndall Effect', 'Colloidal Tyndall beam, blue sky (short wavelength scattering), red danger signals, dark sky for astronauts'],
  ]),

  // Ch 11: Electricity
  ...makeChapterSubtopics('Science', 'Physics', 11, 'Electricity', 'sci-ch11', [
    ['Electric Current, Charge & Potential Difference', 'I = Q/t (Ampere), Q = ne, V = W/Q (Volt), ammeter in series vs voltmeter in parallel'],
    ['Ohm’s Law & V-I Graph Analysis', 'V = IR at constant temperature, slope of V-I vs I-V graph, ohmic resistors'],
    ['Factors Affecting Resistance & Resistivity', 'R = rho * L/A, wire stretching/doubling numericals, alloy nichrome in heating coils vs Cu/Al transmission'],
    ['Resistors in Series & Parallel Circuits', 'Rs = R1+R2+R3, 1/Rp = 1/R1+1/R2, voltage/current division, advantages of parallel domestic wiring'],
    ['Joule’s Law of Heating & Practical Applications', 'H = I^2Rt = VIt = (V^2/R)t, tungsten filament + Ar/N2 bulb, electric fuse alloy & rating'],
    ['Electric Power & Commercial Unit of Energy (kWh)', 'P = VI = I^2R = V^2/R, 1 kWh = 3.6 x 10^6 J, monthly electricity bill numericals'],
  ]),

  // Ch 12: Magnetic Effects of Electric Current
  ...makeChapterSubtopics('Science', 'Physics', 12, 'Magnetic Effects of Electric Current', 'sci-ch12', [
    ['Magnetic Field Lines & Bar Magnet Properties', 'Closed continuous loops N->S outside, S->N inside, density = strength, why two field lines never intersect'],
    ['Field Due to Straight Conductor & Right-Hand Thumb Rule', 'Concentric circles, field proportional to I and inversely to r'],
    ['Circular Loop & Solenoid Magnetic Field', 'Uniform parallel field inside solenoid, electromagnet with soft iron core vs permanent magnet'],
    ['Force on Current-Carrying Conductor & Fleming’s Left-Hand Rule', 'F max when perpendicular to B, direction of alpha/electron beam deflection in magnetic field'],
    ['AC vs DC & Domestic Electric Circuits', 'Live (red/brown), Neutral (black/blue), Earth (green) wires, 220V 50Hz, 15A vs 5A circuits, overloading & short-circuiting'],
  ]),

  // Ch 13: Our Environment
  ...makeChapterSubtopics('Science', 'Biology', 13, 'Our Environment', 'sci-ch13', [
    ['Ecosystem Components & Biodegradable vs Non-Biodegradable Wastes', 'Biotic/abiotic factors, natural vs artificial ecosystems, enzyme specificity & persistence of plastics'],
    ['Food Chains, Food Webs & Trophic Levels', 'Producers, primary/secondary/tertiary consumers, decomposers, unidirectional energy flow'],
    ['10% Energy Law & Biological Magnification', 'Lindeman’s 10% transfer numericals, why food chains have 3–4 levels, DDT/pesticide biomagnification at apex'],
    ['Ozone Layer Depletion & Waste Management', 'UV splitting O2 -> O + O -> O3, CFC breakdown, UNEP 1987 freeze, segregation & 3Rs'],
  ]),
];

// ============================================================================
// SOCIAL SCIENCE (CODE 087) — 4 BOOKS, 20 CHAPTERS (~92 ATOMIC SUBTOPICS)
// ============================================================================
export const SST_SUBTOPICS: SubtopicItem[] = [
  // HISTORY (India and the Contemporary World - II)
  ...makeChapterSubtopics('SST', 'History', 1, 'The Rise of Nationalism in Europe', 'sst-his-ch1', [
    ['French Revolution & Collective Identity Measures', 'La patrie, le citoyen, tricolour, Estates General, Napoleonic Civil Code of 1804 & mixed reactions'],
    ['Liberal Nationalism, Zollverein & Treaty of Vienna (1815)', 'Political/economic liberalism, 1834 Prussian customs union, Metternich conservatism & Mazzini’s Young Italy'],
    ['Age of Revolutions (1830–1848) & Romanticism', 'Greek War of Independence, Grimm brothers/language in Poland, Silesian weavers, Frankfurt Parliament'],
    ['Unification of Germany & Italy', 'Bismarck’s 3 wars (1871 Kaiser William I), Cavour/Garibaldi/Mazzini/Victor Emmanuel II'],
    ['Strange Case of Britain, Allegories & Balkan Crisis', '1707 Act of Union, Marianne & Germania attributes, Slavic nationalism & WWI trigger in Balkans'],
  ]),

  ...makeChapterSubtopics('SST', 'History', 2, 'Nationalism in India', 'sst-his-ch2', [
    ['First World War Impact, Satyagraha & Rowlatt Act', 'Champaran, Kheda, Ahmedabad, Jallianwala Bagh (13 April 1919), Khilafat issue'],
    ['Non-Cooperation Movement Across Towns, Countryside & Plantations', 'Swadeshi boycott, Baba Ramchandra in Awadh, Alluri Sitaram Raju, Assam Inland Emigration Act, Chauri Chaura'],
    ['Simon Commission, Purna Swaraj & Salt March (1930)', 'Lahore Congress 1929, Dandi March, Gandhi-Irwin Pact, Civil Disobedience vs Non-Cooperation'],
    ['Social Groups & Limits of Civil Disobedience', 'Patidars/Jats, poor peasantry, FICCI industrialists, women, Poona Pact (1932) & Dalit/Muslim alienation'],
    ['Sense of Collective Belonging & History Map Work', 'Bharat Mata (Abanindranath Tagore), Vande Mataram, folklore revival, Congress sessions (Calcutta/Nagpur/Madras) & Satyagraha centres'],
  ]),

  ...makeChapterSubtopics('SST', 'History', 3, 'The Making of a Global World (Subtopics 1 to 1.3)', 'sst-his-ch3', [
    ['Pre-Modern Trade & Silk Routes', 'Cowries, overland & sea Silk Routes linking Asia-Europe-Africa, Buddhism/cultural exchange'],
    ['Food Travels: Spaghetti, Potato & Columbian Exchange', 'Crops from Americas (potato, maize, tomato, chillies), Irish Potato Famine dependence'],
    ['Conquest, Disease & Trade (16th Century)', 'Smallpox biological weapon in Americas, Potosi silver mines, El Dorado, shift of trade centre to Europe'],
  ]),

  ...makeChapterSubtopics('SST', 'History', 4, 'Print Culture and the Modern World', 'sst-his-ch4', [
    ['First Printed Books in China, Japan & Europe', 'Woodblock accordion books, Diamond Sutra (868 AD), Marco Polo, Gutenberg’s movable type Bible (1448)'],
    ['Print Revolution, Reformation & Reading Mania', 'Martin Luther’s 95 Theses, Roman Index of Prohibited Books, chapbooks/Biliotheque Bleue, French Revolution link'],
    ['19th Century Print Innovations & Print Arrives in India', 'Power-driven cylindrical press, Goa Portuguese press, Hickey’s Bengal Gazette, religious reform debates (Rammohun Roy, Sambad Kaumudi)'],
    ['Women, Poor People & Vernacular Press Act (1878)', 'Rashsundari Debi (Amar Jiban), Jyotiba Phule (Gulamgiri), Kashibaba, colonial censorship'],
  ]),

  // GEOGRAPHY (Contemporary India - II)
  ...makeChapterSubtopics('SST', 'Geography', 1, 'Resources and Development', 'sst-geo-ch1', [
    ['Resource Planning & Sustainable Development', 'Rio Earth Summit 1992, Agenda 21, 3 steps of resource planning in India, Gandhian conservation'],
    ['Land Utilisation & Land Degradation Remedies', 'Net sown area, mining/overgrazing/over-irrigation causes, afforestation & shelter belts'],
    ['Major Soil Types of India & Soil Conservation', 'Alluvial (Khadar/Bangar), Black (Regur/cotton), Red & Yellow, Laterite, Arid, Forest; contour ploughing & strip cropping'],
  ]),

  ...makeChapterSubtopics('SST', 'Geography', 2, 'Forest and Wildlife Resources', 'sst-geo-ch2', [
    ['Conservation Frameworks & Project Tiger', 'Indian Wildlife Protection Act 1972, Project Tiger 1973, Reserved/Protected/Unclassed forests'],
    ['Community & Conservation Movements', 'Sariska Tiger Reserve, Bhairodev Dakav Sonchuri, Chipko Movement, Beej Bachao Andolan, Joint Forest Management & Sacred Groves'],
  ]),

  ...makeChapterSubtopics('SST', 'Geography', 3, 'Water Resources', 'sst-geo-ch3', [
    ['Water Scarcity Causes & Quantitative vs Qualitative Stress', 'Over-exploitation, unequal access, urbanisation, industrial pollution, Jal Jeevan Mission'],
    ['Multi-Purpose River Projects (Merits & Critiques)', 'Temples of modern India, ecological/sedimentation/displacement issues, Narmada Bachao, major dams map (Bhakra Nangal, Tehri, Hirakud, Sardar Sarovar, Nagarjuna Sagar)'],
    ['Traditional & Modern Rainwater Harvesting', 'Guls/Kuls, Khadins/Johads, Tankas in Rajasthan, Bamboo drip irrigation (Meghalaya), Tamil Nadu rooftop law'],
  ]),

  ...makeChapterSubtopics('SST', 'Geography', 4, 'Agriculture', 'sst-geo-ch4', [
    ['Types of Farming & Cropping Seasons', 'Primitive subsistence (Jhumming), intensive subsistence, commercial plantation; Rabi, Kharif, Zaid'],
    ['Major Food & Cash Crops (Climatic Requirements)', 'Rice, Wheat, Millets (Jowar/Bajra/Ragi), Maize, Pulses, Sugarcane, Oilseeds, Tea, Coffee, Rubber, Cotton, Jute'],
    ['Technological & Institutional Reforms', 'Green & White Revolution, KCC, PAIS, MSP, Bhoodan-Gramdan (Vinoba Bhave)'],
  ]),

  ...makeChapterSubtopics('SST', 'Geography', 5, 'Minerals and Energy Resources', 'sst-geo-ch5', [
    ['Mode of Occurrence of Minerals', 'Igneous/metamorphic veins & lodes, sedimentary beds, residual weathering (bauxite), placer deposits, ocean beds'],
    ['Ferrous, Non-Ferrous & Non-Metallic Minerals', 'Iron ore belts (Odisha-Jharkhand, Durg-Bastar, Ballari, Maharashtra-Goa), Manganese, Copper, Bauxite, Mica, Limestone'],
    ['Conventional vs Non-Conventional Energy & Conservation', 'Coal types (Anthracite/Bituminous/Lignite), Petroleum, Natural Gas, Thermal vs Nuclear plants (map), Solar/Wind/Biogas/Geothermal'],
  ]),

  ...makeChapterSubtopics('SST', 'Geography', 6, 'Manufacturing Industries', 'sst-geo-ch6', [
    ['Importance & Classification of Industries', 'Backbone of development, agro-based vs mineral-based, public/private/joint/cooperative'],
    ['Agro-Based Industries (Cotton Textile & Sugar)', 'Maharashtra-Gujarat cotton localisation, southern shift of sugar mills (higher sucrose, cooperatives)'],
    ['Mineral-Based Industries (Iron & Steel, Aluminium, IT, Chemicals)', 'Chotanagpur plateau concentration, fertiliser/cement/automobile/electronics hubs'],
    ['Industrial Pollution & Environmental Degradation Control', 'Air/water/thermal/noise pollution, 3-phase effluent treatment, NTPC proactive EMS model'],
  ]),

  ...makeChapterSubtopics('SST', 'Geography', 7, 'Lifelines of National Economy (Map Work Focus)', 'sst-geo-ch7', [
    ['Major Sea Ports of India (Map Identification)', 'Kandla, Mumbai, Marmagao, New Mangalore, Kochi, Tuticorin, Chennai, Vishakhapatnam, Paradip, Haldia'],
    ['International Airports of India (Map Identification)', 'Amritsar (Raja Sansi), Delhi (IGI), Mumbai (Chhatrapati Shivaji), Chennai (Meenam Bakkam), Kolkata (Netaji Subhash), Hyderabad (Rajiv Gandhi)'],
  ]),

  // CIVICS (Democratic Politics - II)
  ...makeChapterSubtopics('SST', 'Civics', 1, 'Power Sharing', 'sst-civ-ch1', [
    ['Ethnic Composition of Belgium & Sri Lanka', 'Dutch/French/German in Belgium, Sinhala/Sri Lankan & Indian Tamils, 1956 Majoritarian Act & civil war'],
    ['Belgian Accommodation Model', 'Equal central ministers, autonomous state governments, Brussels equal representation, Community Government'],
    ['Prudential vs Moral Reasons & Forms of Power Sharing', 'Conflict reduction vs spirit of democracy; horizontal, vertical, social-group, and coalition/party sharing'],
  ]),

  ...makeChapterSubtopics('SST', 'Civics', 2, 'Federalism', 'sst-civ-ch2', [
    ['Key Features & Coming Together vs Holding Together Federations', 'Two+ tiers, constitutional jurisdiction, independent judiciary; USA/Switzerland vs India/Belgium/Spain'],
    ['What Makes India a Federal Country (Three Lists)', 'Union, State, Concurrent & Residuary subjects, asymmetric status, constitutional amendment rigidity'],
    ['How Federalism is Practised (Linguistic States & Language Policy)', 'Linguistic state reorganisation, 22 Scheduled Languages, Hindi vs English policy, post-1990 coalition era'],
    ['Decentralisation in India (1992 Amendment)', 'Mandatory regular elections, SC/ST/OBC & 1/3rd women reservation, State Election Commission, Gram Sabha & Zilla Parishad'],
  ]),

  ...makeChapterSubtopics('SST', 'Civics', 3, 'Gender, Religion and Caste', 'sst-civ-ch3', [
    ['Gender Division, Sexual Division of Labour & Women’s Representation', 'Literacy/wage gap, Equal Remuneration Act 1976, Nari Shakti Vandan Adhiniyam & Panchayati Raj seats'],
    ['Religion, Communalism & Secular State', 'Forms of communalism in politics, constitutional secularism in India (no official religion, freedom + reform)'],
    ['Caste in Politics & Politics in Caste', 'Caste inequalities, why elections are not only about caste, politicisation of caste groups'],
  ]),

  ...makeChapterSubtopics('SST', 'Civics', 4, 'Political Parties', 'sst-civ-ch4', [
    ['Functions & Necessity of Political Parties', 'Contest elections, policies, lawmaking, form/run government, opposition, public opinion, welfare access'],
    ['Party Systems & National vs State Party Criteria', 'One/two/multi-party systems, ECI 6% vote + seat criteria, 6 recognised National Parties (BJP, INC, BSP, CPI(M), AAP, NPP)'],
    ['Challenges to Political Parties & Reforms', 'Lack of internal democracy, dynastic succession, money/muscle power, lack of meaningful choice; anti-defection law, affidavit, ECI orders'],
  ]),

  ...makeChapterSubtopics('SST', 'Civics', 5, 'Outcomes of Democracy', 'sst-civ-ch5', [
    ['Accountable, Responsive & Legitimate Government', 'Deliberation/negotiation speed vs acceptability, transparency (RTI), free & fair elections'],
    ['Economic Growth, Inequality & Poverty Reduction', 'Dictatorship vs democracy growth comparison, political equality vs economic disparity'],
    ['Accommodation of Social Diversity & Dignity of Citizens', 'Majority-minority collaboration rule, women’s & disadvantaged castes’ dignity claims as democracy’s success test'],
  ]),

  // ECONOMICS (Understanding Economic Development)
  ...makeChapterSubtopics('SST', 'Economics', 1, 'Development', 'sst-eco-ch1', [
    ['Different Developmental Goals & Income + Non-Income Criteria', 'Conflicting goals (dam vs tribal), security, respect, freedom, equal treatment'],
    ['World Bank Per Capita Income vs UNDP HDI', 'Average income limitation (hides disparities), IMR, Literacy Rate, Net Attendance Ratio, Kerala vs Haryana'],
    ['Public Facilities, BMI & Sustainability of Development', 'Collective provision (PDS, schools, healthcare), groundwater overuse & exhaustible crude oil'],
  ]),

  ...makeChapterSubtopics('SST', 'Economics', 2, 'Sectors of the Indian Economy', 'sst-eco-ch2', [
    ['Primary, Secondary & Tertiary Sectors + GDP Calculation', 'Interdependence, final goods vs intermediate goods to avoid double counting'],
    ['Historical Shift, Rising Tertiary Sector & Disguised Unemployment', 'Why services lead GDP while agriculture still employs ~45%, underemployment & MGNREGA 2005 (100 days)'],
    ['Organised vs Unorganised & Public vs Private Sectors', 'Job security/benefits protection for unorganised workers, public sector welfare role'],
  ]),

  ...makeChapterSubtopics('SST', 'Economics', 3, 'Money and Credit', 'sst-eco-ch3', [
    ['Money as Medium of Exchange & Modern Forms of Money', 'Double coincidence of wants elimination, RBI currency authority, demand deposits & cheques'],
    ['Loan Activities of Banks & Two Credit Situations', '15% cash reserve, interest spread, positive credit (Salim) vs debt trap (Swapna)'],
    ['Terms of Credit, Formal vs Informal Credit & SHGs', 'Interest rate, collateral, documentation; RBI supervision vs moneylender exploitation; Self-Help Groups (15–20 women) & Grameen Bank'],
  ]),

  ...makeChapterSubtopics('SST', 'Economics', 4, 'Globalisation and the Indian Economy (Syllabus Portions)', 'sst-eco-ch4', [
    ['What is Globalisation & Role of MNCs', 'Rapid integration/interconnection between countries through foreign trade & foreign investment'],
    ['Factors Enabling Globalisation', 'Rapid improvement in transportation (containers) & ICT (internet/telecom), liberalisation of trade barriers'],
  ]),
];

export const ALL_SCIENCE_SST_SUBTOPICS: SubtopicItem[] = [
  ...SCIENCE_SUBTOPICS,
  ...SST_SUBTOPICS,
];

// ============================================================================
// MATHEMATICS (CODE 041) — 14 CHAPTERS
// ============================================================================
export const MATHS_CHAPTERS: MathsChapterItem[] = [
  {
    id: 'math-ch01',
    chapterNumber: 1,
    title: 'Real Numbers',
    weightageHint: '6 Marks · Number Systems',
    keyArchetypes: [
      'Fundamental Theorem of Arithmetic prime factorisation',
      'HCF × LCM = a × b verification & 3-number trap',
      'Prove √2, √3, √5 or (a + b√p) is irrational',
      'Word problems on bells/traffic lights/circular tracks (LCM) & largest container/columns (HCF)',
      'Ending with digit 0 check (4^n / 6^n lacks factor 5)',
    ],
  },
  {
    id: 'math-ch02',
    chapterNumber: 2,
    title: 'Polynomials',
    weightageHint: '3–4 Marks · Algebra',
    keyArchetypes: [
      'Graphical count of zeroes from x-axis intersections',
      'Verify α + β = -b/a and αβ = c/a',
      'Symmetric expressions: α² + β², 1/α + 1/β, α³ + β³, α/β + β/α',
      'Forming quadratic polynomial with transformed zeroes (2α+1, 2β+1)',
      'Finding parameter k when one zero is negative/reciprocal/multiple of the other',
    ],
  },
  {
    id: 'math-ch03',
    chapterNumber: 3,
    title: 'Pair of Linear Equations in Two Variables',
    weightageHint: '5–6 Marks · Algebra',
    keyArchetypes: [
      'Consistency ratios a1/a2, b1/b2, c1/c2 for unique / infinite / no solution (find k)',
      'Graphical solution + area of triangle formed with x/y axis',
      'Substitution & elimination with symmetric large coefficients (e.g. 99x + 101y)',
      'Age, two-digit reversed number, fraction & fixed+variable taxi/hostel word problems',
      'Upstream/downstream speed & train journey problems',
    ],
  },
  {
    id: 'math-ch04',
    chapterNumber: 4,
    title: 'Quadratic Equations',
    weightageHint: '5–6 Marks · Algebra',
    keyArchetypes: [
      'Factorisation & quadratic formula with radical/fractional coefficients',
      'Discriminant D = b² - 4ac for equal/real/distinct roots (find k)',
      'Time-speed-distance word problems (train faster by 5 km/h saves 1 hr)',
      'Two water taps filling a tank together',
      'Consecutive integers, right triangle sides & rectangular field area problems',
    ],
  },
  {
    id: 'math-ch05',
    chapterNumber: 5,
    title: 'Arithmetic Progressions',
    weightageHint: '5–6 Marks · Algebra',
    keyArchetypes: [
      'nth term from start vs nth term from end',
      'Finding first negative term or divisibility count (e.g. 3-digit multiples of 7)',
      'Sum Sn formula & recovering an = Sn - S(n-1)',
      'Ratio of sums Sn/S’n -> ratio of mth terms',
      'Case-study word problems (stacked logs, auditorium rows, instalments, spiral length)',
    ],
  },
  {
    id: 'math-ch06',
    chapterNumber: 6,
    title: 'Triangles',
    weightageHint: '7–8 Marks · Geometry',
    keyArchetypes: [
      'Basic Proportionality Theorem (Thales Theorem) — full statement & proof',
      'Converse of BPT & trapezium diagonal ratio proof',
      'AA, SAS, SSS similarity proofs in overlapping & right triangles',
      'Shadow/lamp-post height & median proportionality proofs',
      'Perimeter ratio & altitude ratio of similar triangles',
    ],
  },
  {
    id: 'math-ch07',
    chapterNumber: 7,
    title: 'Coordinate Geometry',
    weightageHint: '6 Marks · Coordinate Geometry',
    keyArchetypes: [
      'Distance formula: equidistant point on x/y-axis & type of quadrilateral (rhombus vs square)',
      'Section formula: finding ratio k:1 when divided by x/y-axis or line',
      'Trisection & four-equal-parts coordinates',
      'Midpoint formula for 4th vertex of parallelogram & circle diameter endpoint',
      'Collinearity & right-angled isosceles verification',
    ],
  },
  {
    id: 'math-ch08',
    chapterNumber: 8,
    title: 'Introduction to Trigonometry',
    weightageHint: '6–7 Marks · Trigonometry',
    keyArchetypes: [
      'Trigonometric ratios from right triangle + finding expression value',
      'Standard angles (0°, 30°, 45°, 60°, 90°) exact evaluation & finding A, B from sin(A-B), cos(A+B)',
      'Identity proofs using sin²θ + cos²θ = 1, 1 + tan²θ = sec²θ, 1 + cot²θ = cosec²θ',
      'Rationalising √((1+sinθ)/(1-sinθ)) and (sinθ - cosθ + 1)/(sinθ + cosθ - 1) proofs',
      'Eliminating θ from x = a secθ + b tanθ type equations',
    ],
  },
  {
    id: 'math-ch09',
    chapterNumber: 9,
    title: 'Some Applications of Trigonometry',
    weightageHint: '5–6 Marks · Trigonometry',
    keyArchetypes: [
      'Two angles of elevation/depression from same line (tower + flagstaff / two ships)',
      'Moving car approaching tower (uniform speed time to reach foot)',
      'Angle of elevation of cloud & depression of its lake reflection',
      'Two equal poles on opposite sides of road + broken tree height',
      'Observer height adjustment (1.5 m eye level) & balloon horizontal drift',
    ],
  },
  {
    id: 'math-ch10',
    chapterNumber: 10,
    title: 'Circles',
    weightageHint: '7–8 Marks · Geometry',
    keyArchetypes: [
      'Theorem 10.1 (tangent ⊥ radius) & Theorem 10.2 (equal tangents from external point) proofs',
      'Angle between tangents + central angle supplementary proof (∠PTQ = 2∠OPQ)',
      'Quadrilateral circumscribing a circle: AB + CD = AD + BC & parallelogram -> rhombus',
      'Triangle circumscribing a circle (finding sides BD, CD using area/Heron)',
      'Concentric circles chord length & intersecting parallel tangents right-angle proof',
    ],
  },
  {
    id: 'math-ch11',
    chapterNumber: 11,
    title: 'Areas Related to Circles',
    weightageHint: '4–5 Marks · Mensuration',
    keyArchetypes: [
      'Arc length (θ/360 × 2πr) & minor/major sector area',
      'Minor & major segment area (sector − triangle area for 60°, 90°, 120°)',
      'Clock minute-hand sweep & car wiper swept area',
      'Grazing horse tied to corner of square/rectangular field',
      'Brooch wire length & circular table-cover 6 equal designs',
    ],
  },
  {
    id: 'math-ch12',
    chapterNumber: 12,
    title: 'Surface Areas and Volumes',
    weightageHint: '5–6 Marks · Mensuration',
    keyArchetypes: [
      'Combined CSA: capsule (cylinder + 2 hemispheres), tent (cylinder + cone), toy (cone + hemisphere)',
      'Hollowed-out cavities: cone scooped from cylinder / hemisphere cut from cube (adding inner CSA!)',
      'Solid pen-stand with conical depressions & gulab jamun syrup volume',
      'Rocket / bird-bath / wooden article total painted area',
      'Exact π vs 22/7 vs 3.14 instruction compliance & unit conversions',
    ],
  },
  {
    id: 'math-ch13',
    chapterNumber: 13,
    title: 'Statistics',
    weightageHint: '6–7 Marks · Statistics & Probability',
    keyArchetypes: [
      'Mean by Direct, Assumed Mean & Step-Deviation methods',
      'Mode of grouped data (modal class f1, f0, f2 trap)',
      'Median of grouped data & converting inclusive / less-than / more-than distributions',
      'Finding 1 or 2 missing frequencies (x, y) given mean or median + total N',
      'Empirical relationship: 3 Median = Mode + 2 Mean',
    ],
  },
  {
    id: 'math-ch14',
    chapterNumber: 14,
    title: 'Probability',
    weightageHint: '4–5 Marks · Statistics & Probability',
    keyArchetypes: [
      '52 playing cards: face cards (12), red queens, neither king nor queen, black spades',
      'Two dice thrown simultaneously (36 outcomes: sum, product, doublet, at least one 5)',
      'Three coins tossed (8 outcomes: at least 2 heads, at most 1 tail)',
      'Leap year / non-leap year 53 Sundays trap',
      'Defective bulbs, numbered discs (prime/perfect square/divisible) & missing balls algebra',
    ],
  },
];

// ============================================================================
// LANGUAGES LAB — ENGLISH COMMUNICATIVE (101) & HINDI COURSE B (085)
// ============================================================================
export const LANGUAGE_LITERATURE: LanguageLitItem[] = [
  // English Communicative (Code 101) — Interact in English: Literature Reader (13 chapters)
  { id: 'eng-lit-01', language: 'English', book: 'Interact in English · Literature Reader', genre: 'Prose', title: 'Two Gentlemen of Verona', author: 'A. J. Cronin' },
  { id: 'eng-lit-02', language: 'English', book: 'Interact in English · Literature Reader', genre: 'Prose', title: 'Mrs. Packletide’s Tiger', author: 'Saki (H. H. Munro)' },
  { id: 'eng-lit-03', language: 'English', book: 'Interact in English · Literature Reader', genre: 'Prose', title: 'The Letter', author: 'Dhumaketu' },
  { id: 'eng-lit-04', language: 'English', book: 'Interact in English · Literature Reader', genre: 'Prose', title: 'A Shady Plot', author: 'Elsie Brown' },
  { id: 'eng-lit-05', language: 'English', book: 'Interact in English · Literature Reader', genre: 'Prose', title: 'Patol Babu, Film Star', author: 'Satyajit Ray' },
  { id: 'eng-lit-06', language: 'English', book: 'Interact in English · Literature Reader', genre: 'Prose', title: 'Virtually True', author: 'Paul Stewart' },
  { id: 'eng-lit-07', language: 'English', book: 'Interact in English · Literature Reader', genre: 'Poetry', title: 'The Frog and the Nightingale', author: 'Vikram Seth' },
  { id: 'eng-lit-08', language: 'English', book: 'Interact in English · Literature Reader', genre: 'Poetry', title: 'Not Marble, nor the Gilded Monuments', author: 'William Shakespeare' },
  { id: 'eng-lit-09', language: 'English', book: 'Interact in English · Literature Reader', genre: 'Poetry', title: 'Ozymandias', author: 'Percy Bysshe Shelley' },
  { id: 'eng-lit-10', language: 'English', book: 'Interact in English · Literature Reader', genre: 'Poetry', title: 'The Rime of the Ancient Mariner', author: 'S. T. Coleridge' },
  { id: 'eng-lit-11', language: 'English', book: 'Interact in English · Literature Reader', genre: 'Poetry', title: 'Snake', author: 'D. H. Lawrence' },
  { id: 'eng-lit-12', language: 'English', book: 'Interact in English · Literature Reader', genre: 'Drama', title: 'The Dear Departed', author: 'Stanley Houghton' },
  { id: 'eng-lit-13', language: 'English', book: 'Interact in English · Literature Reader', genre: 'Drama', title: 'Julius Caesar', author: 'William Shakespeare' },

  // Hindi Course B (Code 085) — NCERT Sparsh Bhag 2 (स्पर्श भाग-2) & Sanchayan Bhag 2 (संचयन भाग-2)
  { id: 'hin-lit-01', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Poetry', title: 'Sakhi (साखी)', author: 'कबीर (Kabir)' },
  { id: 'hin-lit-02', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Poetry', title: 'Pad (पद)', author: 'मीरा (Meera)' },
  { id: 'hin-lit-03', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Poetry', title: 'Manushyata (मनुष्यता)', author: 'मैथिलीशरण गुप्त (Maithilisharan Gupt)' },
  { id: 'hin-lit-04', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Poetry', title: 'Parvat Pradesh mein Pavas (पर्वत प्रदेश में पावस)', author: 'सुमित्रानंदन पंत (Sumitranandan Pant)' },
  { id: 'hin-lit-05', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Poetry', title: 'Top (तोप)', author: 'वीरेन डंगवाल (Viren Dangwal)' },
  { id: 'hin-lit-06', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Poetry', title: 'Kar Chale Hum Fida (कर चले हम फ़िदा)', author: 'कैफ़ी आज़मी (Kaifi Azmi)' },
  { id: 'hin-lit-07', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Poetry', title: 'Aatmatran (आत्मत्राण)', author: 'रवींद्रनाथ ठाकुर (Rabindranath Tagore)' },
  { id: 'hin-lit-08', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Prose', title: 'Bade Bhai Sahab (बड़े भाई साहब)', author: 'प्रेमचंद (Premchand)' },
  { id: 'hin-lit-09', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Prose', title: 'Diary ka Ek Panna (डायरी का एक पन्ना)', author: 'सीताराम सेकसरिया (Sitaram Seksariya)' },
  { id: 'hin-lit-10', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Prose', title: 'Tantara-Vamiro Katha (तताँरा-वामीरो कथा)', author: 'लीलाधर मंडलोई (Leeladhar Mandloi)' },
  { id: 'hin-lit-11', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Prose', title: 'Teesri Kasam ke Shilpakar Shailendra (तीसरी कसम के शिल्पकार शैलेंद्र)', author: 'प्रहलाद अग्रवाल (Prahlad Agrawal)' },
  { id: 'hin-lit-12', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Prose', title: 'Ab Kahan Doosre ke Dukh se Dukhi Hone Wale (अब कहाँ दूसरे के दुख से दुखी होने वाले)', author: 'निदा फ़ाज़ली (Nida Fazli)' },
  { id: 'hin-lit-13', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Prose', title: 'Patjhar mein Tooti Pattiyan (पतझर में टूटी पत्तियाँ)', author: 'रवींद्र केलेकर (Ravindra Kelekar)' },
  { id: 'hin-lit-14', language: 'Hindi', book: 'Sparsh Bhag 2', genre: 'Prose', title: 'Kartoos (कारतूस)', author: 'हबीब तनवीर (Habib Tanvir)' },
  { id: 'hin-lit-15', language: 'Hindi', book: 'Sanchayan Bhag 2', genre: 'Supplementary', title: 'Harihar Kaka (हरिहर काका)', author: 'मिथिलेश्वर (Mithileshwar)' },
  { id: 'hin-lit-16', language: 'Hindi', book: 'Sanchayan Bhag 2', genre: 'Supplementary', title: 'Sapnon ke se Din (सपनों के-से दिन)', author: 'गुरदयाल सिंह (Gurdayal Singh)' },
  { id: 'hin-lit-17', language: 'Hindi', book: 'Sanchayan Bhag 2', genre: 'Supplementary', title: 'Topi Shukla (टोपी शुक्ला)', author: 'राही मासूम रज़ा (Rahi Masoom Raza)' },
];

export const WRITING_FORMATS: WritingFormatItem[] = [
  // English 101
  {
    id: 'eng-wrt-01',
    language: 'English',
    title: 'Formal Letter (Editor / Complaint / Inquiry / Placing Order)',
    wordLimit: '120 words',
    marks: 7,
    samplePrompts: [
      'Letter to the Editor highlighting deteriorating air quality near school zones & actionable municipal steps',
      'Complaint letter to an electronics vendor regarding a malfunctioning interactive smartboard delivered to your school',
      'Inquiry letter to a certified robotics institute seeking course duration, lab fee, and weekend batch details',
      'Placing an order for 40 laboratory glassware sets and micro-slides for the school Science wing',
    ],
  },
  {
    id: 'eng-wrt-02',
    language: 'English',
    title: 'Email Writing (Formal School / Official Application)',
    wordLimit: '50 words',
    marks: 3,
    samplePrompts: [
      'Email to the Principal requesting permission to set up a student-led book exchange desk during recess',
      'Email to the Transport In-charge requesting a temporary bus-route stop change due to road construction',
      'Email to the Librarian requesting renewal of CBSE reference encyclopaedias for pre-board preparation',
    ],
  },
  {
    id: 'eng-wrt-03',
    language: 'English',
    title: 'Factual Description (Person / Object / Place)',
    wordLimit: '100 words',
    marks: 4,
    samplePrompts: [
      'Factual description of a solar-powered study desk lamp you recently purchased (structure, features, utility)',
      'Factual description of your school’s newly renovated Science laboratory using crisp objective detail',
      'Factual description of an inspiring community library volunteer without slipping into narrative storytelling',
    ],
  },
  {
    id: 'eng-wrt-04',
    language: 'English',
    title: 'Article Writing (MCB Theme-Based)',
    wordLimit: '150 words',
    marks: 8,
    samplePrompts: [
      'Article on "Digital Minimalism for Teenagers: Reclaiming Deep Focus" (MCB: Science / Education)',
      'Article on "Heritage Tourism vs Ecological Preservation in India" (MCB: Travel & Tourism)',
      'Article on "Preventive Health & Sleep Hygiene Among Board Students" (MCB: Health & Medicine)',
    ],
  },

  // Hindi Course B
  {
    id: 'hin-wrt-01',
    language: 'Hindi',
    title: 'Anuchhed Lekhan (अनुच्छेद लेखन)',
    wordLimit: '120 shabd',
    marks: 5,
    samplePrompts: [
      'आधुनिक जीवन में समय-प्रबंधन का महत्व (संकेत बिंदु: विद्यार्थी जीवन, अनुशासन, सफलता की कुंजी)',
      'जल संरक्षण: आज की सबसे बड़ी आवश्यकता (संकेत बिंदु: घटता भू-जल, वर्षा जल संचयन, हमारी भूमिका)',
      'कृत्रिम बुद्धिमत्ता (AI) और शिक्षा का भविष्य (संकेत बिंदु: अवसर, विवेकपूर्ण उपयोग, सावधानियाँ)',
    ],
  },
  {
    id: 'hin-wrt-02',
    language: 'Hindi',
    title: 'Aupcharik Patra (औपचारिक पत्र)',
    wordLimit: '100 shabd',
    marks: 5,
    samplePrompts: [
      'नगर निगम अधिकारी को क्षेत्र में नियमित स्वच्छता एवं कूड़ा निस्तारण हेतु औपचारिक पत्र',
      'विद्यालय के प्रधानाचार्य को पुस्तकालय में हिंदी साहित्य एवं संदर्भ पुस्तकों की वृद्धि हेतु प्रार्थना पत्र',
      'संपादक को सड़क सुरक्षा नियमों के प्रति युवाओं में जागरूकता बढ़ाने हेतु पत्र',
    ],
  },
  {
    id: 'hin-wrt-03',
    language: 'Hindi',
    title: 'Soochna Lekhan (सूचना लेखन)',
    wordLimit: '60 shabd',
    marks: 4,
    samplePrompts: [
      'विद्यालय की साहित्य परिषद की ओर से अंतर-विद्यालयी वाद-विवाद प्रतियोगिता हेतु सूचना (बॉक्स सहित)',
      'रेजिडेंट वेलफेयर एसोसिएशन की ओर से रविवार को होने वाले वृक्षारोपण अभियान हेतु सूचना',
    ],
  },
  {
    id: 'hin-wrt-04',
    language: 'Hindi',
    title: 'Vigyapan Lekhan (विज्ञापन लेखन)',
    wordLimit: '40 shabd',
    marks: 3,
    samplePrompts: [
      'पर्यावरण अनुकूल जूट एवं कपड़े के थैलों के लिए आकर्षक विज्ञापन (बॉक्स, नारा एवं संपर्क सहित)',
      'योग एवं ध्यान केंद्र के नए प्रातःकालीन सत्र हेतु प्रभावी विज्ञापन',
    ],
  },
  {
    id: 'hin-wrt-05',
    language: 'Hindi',
    title: 'Laghukatha / Aupcharik Email (लघुकथा / औपचारिक ई-मेल)',
    wordLimit: '100 shabd',
    marks: 5,
    samplePrompts: [
      '"ईमानदारी का पुरस्कार" विषय पर शिक्षाप्रद लघुकथा (शीर्षक, सुगठित कथानक एवं सीख सहित)',
      'बैंक शाखा प्रबंधक को एटीएम कार्ड गुम होने पर तत्काल ब्लॉक करवाने हेतु औपचारिक ई-मेल',
    ],
  },
];

export const GRAMMAR_UNITS: GrammarUnitItem[] = [
  // English 101
  { id: 'eng-grm-01', language: 'English', title: 'Tenses', ruleFocus: 'Sequence of tenses, present perfect vs simple past, past perfect before past action, conditionals' },
  { id: 'eng-grm-02', language: 'English', title: 'Modals', ruleFocus: 'Obligation (must/ought to/should), deduction (must/can’t), polite request (could/would), past habit (used to)' },
  { id: 'eng-grm-03', language: 'English', title: 'Subject-Verb Concord', ruleFocus: 'Collective nouns, either/neither proximity rule, each/every singular verb, "a number of" vs "the number of"' },
  { id: 'eng-grm-04', language: 'English', title: 'Reported Speech', ruleFocus: 'Statements, WH/Yes-No questions, commands/requests, backshift exceptions for universal truths & time/place adverbs' },
  { id: 'eng-grm-05', language: 'English', title: 'Determiners', ruleFocus: 'Articles (a/an/the/zero), few/a few/the few, little/a little/the little, some/any, much/many, each/every' },
  { id: 'eng-grm-06', language: 'English', title: 'Clauses', ruleFocus: 'Noun, Relative (defining/non-defining who/which/whose/whom), and Adverb clauses of time, condition, concession' },

  // Hindi Course B
  { id: 'hin-grm-01', language: 'Hindi', title: 'Padbandh (पदबंध)', ruleFocus: 'संज्ञा, सर्वनाम, विशेषण, क्रिया एवं क्रिया-विशेषण पदबंध — शीर्ष पद (अंतिम पद) की पहचान' },
  { id: 'hin-grm-02', language: 'Hindi', title: 'Rachna ke Aadhar par Vakya Rupantaran (वाक्य रूपांतरण)', ruleFocus: 'सरल, संयुक्त (और/किंतु/इसलिए) एवं मिश्र वाक्य (प्रधान + आश्रित उपवाक्य) का सटीक रूपांतरण' },
  { id: 'hin-grm-03', language: 'Hindi', title: 'Samas (समास)', ruleFocus: 'अव्ययीभाव, तत्पुरुष, कर्मधारय, द्विगु, द्वंद्व एवं बहुव्रीहि समास — विग्रह के आधार पर भेद निर्धारण' },
  { id: 'hin-grm-04', language: 'Hindi', title: 'Muhavare (मुहावरे)', ruleFocus: 'स्पर्श पाठों से संबंधित मुहावरों का सटीक अर्थ एवं संदर्भानुकूल वाक्य-प्रयोग' },
];

// ============================================================================
// INFORMATION TECHNOLOGY (CODE 402) — 4 TECHNICAL + 5 EMPLOYABILITY UNITS
// ============================================================================
export const IT_UNITS: ITUnitItem[] = [
  // Part B: Subject-Specific Skills (High Weightage — 40 Marks)
  {
    id: 'it-tech-01',
    category: 'technical',
    unitNumber: 1,
    title: 'Digital Documentation (Advanced) — LibreOffice Writer',
    marksWeightage: '8 Marks · High Yield',
    highYieldTopics: [
      '6 Style categories (Page, Paragraph, Character, Frame, List, Table) & Fill Format Mode',
      'Image cropping, text wrapping, anchoring, grouping & arrangement',
      'Creating & updating Table of Contents (ToC) using Heading hierarchy',
      'Templates (default, import/export) & Track Changes / Compare Documents',
    ],
  },
  {
    id: 'it-tech-02',
    category: 'technical',
    unitNumber: 2,
    title: 'Electronic Spreadsheet (Advanced) — LibreOffice Calc',
    marksWeightage: '10 Marks · High Yield',
    highYieldTopics: [
      'Data Consolidation, Subtotals & What-If Analysis (Scenarios, Goal Seek, Solver)',
      'Linking spreadsheets (relative vs absolute hyperlinks, external sheet references)',
      'Sharing spreadsheets, Track Changes, Merge & Accept/Reject comments',
      'Recording & running Macros + passing arguments / sorting via Macro',
    ],
  },
  {
    id: 'it-tech-03',
    category: 'technical',
    unitNumber: 3,
    title: 'Database Management System (RDBMS) — LibreOffice Base',
    marksWeightage: '12 Marks · Highest Weightage',
    highYieldTopics: [
      'Flat file vs Relational DB, Primary Key, Composite Key, Foreign Key & Candidate Key',
      'Data types (VARCHAR, CHAR, INTEGER, DATE, BOOLEAN) & Referential Integrity',
      'One-to-One, One-to-Many, Many-to-Many relationships',
      'SQL Queries (SELECT, WHERE, ORDER BY, UPDATE, INSERT, DELETE) + Forms & Reports',
    ],
  },
  {
    id: 'it-tech-04',
    category: 'technical',
    unitNumber: 4,
    title: 'Maintain Healthy, Safe & Secure Working Environment / Web Applications & Security',
    marksWeightage: '10 Marks · High Yield',
    highYieldTopics: [
      'Workplace hazards (physical, chemical, biological, ergonomic), fire extinguisher classes (A/B/C/D)',
      'First aid, evacuation protocols, musculoskeletal ergonomics (eye strain, posture)',
      'Accessibility options (Sticky/Filter/Toggle Keys), networking basics (LAN/WAN, DSL/Wi-Fi, P2P vs Client-Server)',
      'Online safety, strong passwords, phishing, firewall, clearing browser cache & cyber hygiene',
    ],
  },

  // Part A: Employability Skills (10 Marks)
  {
    id: 'it-emp-01',
    category: 'employability',
    unitNumber: 1,
    title: 'Communication Skills — II',
    marksWeightage: '2 Marks',
    highYieldTopics: ['7 Cs of Effective Communication', 'Verbal, Non-verbal & Visual channels', 'Communication cycle & feedback types', 'Barriers to communication'],
  },
  {
    id: 'it-emp-02',
    category: 'employability',
    unitNumber: 2,
    title: 'Self-Management Skills — II',
    marksWeightage: '2 Marks',
    highYieldTopics: ['Stress management techniques (ABC model)', 'Self-awareness & emotional intelligence', 'Self-motivation (internal vs external)', 'SMART goal setting & time management'],
  },
  {
    id: 'it-emp-03',
    category: 'employability',
    unitNumber: 3,
    title: 'Information & Communication Technology (ICT) Skills — II',
    marksWeightage: '2 Marks',
    highYieldTopics: ['Operating system functions & file management', 'Computer care & preventive maintenance', 'Viruses, worms, Trojans, spyware & antivirus protection'],
  },
  {
    id: 'it-emp-04',
    category: 'employability',
    unitNumber: 4,
    title: 'Entrepreneurial Skills — II',
    marksWeightage: '2 Marks',
    highYieldTopics: ['Qualities & functions of an entrepreneur', 'Myths vs reality about entrepreneurship', 'Role in society (wealth sharing, employment, lower prices)'],
  },
  {
    id: 'it-emp-05',
    category: 'employability',
    unitNumber: 5,
    title: 'Green Skills — II',
    marksWeightage: '2 Marks',
    highYieldTopics: ['Sustainable development definition & 17 UN SDGs', 'Organic farming, vermicomposting, rainwater harvesting & green jobs'],
  },
];

// ============================================================================
// UNIFIED LOOKUP INDEX
// ============================================================================
export interface UnifiedItemMeta {
  id: string;
  subject: SubjectKey;
  tab: TabId;
  chapter: string;
  label: string;
  discipline?: Discipline;
  defaultMode:
    | 'subtopic'
    | 'maths_variation'
    | 'lit_alignment'
    | 'writing'
    | 'grammar'
    | 'it_pyq';
}

const itemIndex = new Map<string, UnifiedItemMeta>();

for (const s of ALL_SCIENCE_SST_SUBTOPICS) {
  itemIndex.set(s.id, {
    id: s.id,
    subject: s.subject,
    tab: 'science-sst',
    chapter: `Chapter ${s.chapterNumber}: ${s.chapterTitle}`,
    label: `${s.discipline}: ${s.title}`,
    discipline: s.discipline,
    defaultMode: 'subtopic',
  });
}

for (const m of MATHS_CHAPTERS) {
  itemIndex.set(m.id, {
    id: m.id,
    subject: 'Maths',
    tab: 'maths',
    chapter: `Chapter ${m.chapterNumber}: ${m.title}`,
    label: `Maths Ch ${m.chapterNumber}: ${m.title}`,
    defaultMode: 'maths_variation',
  });
}

for (const l of LANGUAGE_LITERATURE) {
  itemIndex.set(l.id, {
    id: l.id,
    subject: l.language,
    tab: 'languages',
    chapter: `${l.book} (${l.genre})`,
    label: `${l.language} Literature: ${l.title}`,
    defaultMode: 'lit_alignment',
  });
}

for (const w of WRITING_FORMATS) {
  itemIndex.set(w.id, {
    id: w.id,
    subject: w.language,
    tab: 'languages',
    chapter: 'Writing Skills',
    label: `${w.language} Writing: ${w.title}`,
    defaultMode: 'writing',
  });
}

for (const g of GRAMMAR_UNITS) {
  itemIndex.set(g.id, {
    id: g.id,
    subject: g.language,
    tab: 'languages',
    chapter: 'Grammar',
    label: `${g.language} Grammar: ${g.title}`,
    defaultMode: 'grammar',
  });
}

for (const u of IT_UNITS) {
  itemIndex.set(u.id, {
    id: u.id,
    subject: 'IT',
    tab: 'it',
    chapter: u.category === 'technical' ? `Part B, Unit ${u.unitNumber}` : `Part A, Unit ${u.unitNumber}`,
    label: `IT 402: ${u.title}`,
    defaultMode: 'it_pyq',
  });
}

export function getItemMetaById(id: string): UnifiedItemMeta | undefined {
  return itemIndex.get(id);
}

export function getAllTrackedItems(): UnifiedItemMeta[] {
  return Array.from(itemIndex.values());
}
