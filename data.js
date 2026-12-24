// Sections, options, colour themes and city style tips
const CATS={
 clothing:{n:'Clothing',subs:{outerwear:'Coats and jackets',scarves:'Scarves',tops:'Tops',knits:'Knitwear',dresses:'Dresses',bottoms:'Bottoms',swim:'Swimwear'}},
 shoes:{n:'Shoes',subs:{heels:'Heels',boots:'Boots',flats:'Flats',sneakers:'Sneakers',sandals:'Sandals'}},
 bags:{n:'Bags',subs:{shoulder:'Shoulder bags',totes:'Totes',evening:'Evening'}},
 accessories:{n:'Accessories',subs:{jewelry:'Jewelry',hats:'Hats',sunglasses:'Sunglasses',hair_acc:'Hair accessories',belts:'Belts'}},
 makeup:{n:'Makeup',subs:{lips:'Lips',eyes:'Eyes',cheeks:'Cheeks',face:'Face',nails:'Nails'}},
 perfume:{n:'Perfume',subs:{floral:'Floral',fresh:'Fresh',woody:'Woody',gourmand:'Gourmand'}},
 skincare:{n:'Skin and hair',subs:{treat:'Serums and treatments',tone:'Toners and mists',cleanse:'Cleansers',moisturize:'Moisturizers',hand:'Hand care',sun:'Sunscreen',mask:'Masks',body:'Body care',hair:'Hair care'}}};
const SEASONS=['spring','summer','fall','winter'],OCC={everyday:'Everyday',work:'Work',party:'Going out',formal:'Formal'};
const BEAUTY=['makeup','perfume','skincare'];
const THEMES={noir:'Noir',bordeaux:'Bordeaux',olive:'Olive',stone:'Stone'};
const LAYOUTS={rail:'Rail',index:'Grid',flatlay:'Flat lay'};

// What to wear in a few cities. Style only: the weather always comes from Open-Meteo.
const STYLE={
 'Paris':{subs:['outerwear','flats','scarves'],tip:'Tailored neutrals, a good coat and flat shoes you can walk in all day.'},
 'London':{subs:['outerwear','boots','knits'],tip:'Layers and a trench or long coat, with shoes that can take a shower.'},
 'New York':{subs:['outerwear','boots','sneakers'],tip:'Dark basics with one sharp piece, plus comfortable shoes.'},
 'Tokyo':{subs:['knits','bottoms','flats'],tip:'Clean layers, longer hemlines and shoes that slip off easily.'},
 'Hong Kong':{subs:['dresses','tops','sneakers'],tip:'Light fabrics outdoors and a layer for strong air conditioning.'},
 'Los Angeles':{subs:['bottoms','sneakers','sunglasses'],tip:'Relaxed daytime pieces and a jacket after sunset.'},
 'Mexico City':{subs:['dresses','outerwear','flats'],tip:'Colour by day and a jacket for dinner.'},
 'Dubai':{subs:['dresses','sandals','sunglasses'],tip:'Loose, breathable pieces with shoulders and knees covered in malls and mosques.'},
 'Bali':{subs:['dresses','sandals','tops'],tip:'Airy dresses and sandals, with a scarf to cover up at temples.'},
 'Reykjavik':{subs:['outerwear','knits','boots','scarves'],tip:'Warm knits under a windproof coat, and boots with grip.'}};
