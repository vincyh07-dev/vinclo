// Sections, options, colour themes and typical-climate fallback
const CATS={
 clothing:{n:'Clothing',subs:{dresses:'Dresses',tops:'Tops',knits:'Knitwear',bottoms:'Bottoms',outerwear:'Coats and jackets',scarves:'Scarves',swim:'Swimwear'}},
 shoes:{n:'Shoes',subs:{heels:'Heels',boots:'Boots',flats:'Flats',sneakers:'Sneakers',sandals:'Sandals'}},
 bags:{n:'Bags',subs:{shoulder:'Shoulder bags',totes:'Totes',evening:'Evening'}},
 accessories:{n:'Accessories',subs:{jewelry:'Jewelry',hats:'Hats',sunglasses:'Sunglasses',hair_acc:'Hair accessories',belts:'Belts'}},
 makeup:{n:'Makeup',subs:{lips:'Lips',eyes:'Eyes',cheeks:'Cheeks',face:'Face',nails:'Nails'}},
 perfume:{n:'Perfume',subs:{floral:'Floral',fresh:'Fresh',woody:'Woody',gourmand:'Gourmand'}},
 skincare:{n:'Skin and hair',subs:{cleanse:'Cleansers',tone:'Toners and mists',treat:'Serums and treatments',moisturize:'Moisturizers',hand:'Hand care',sun:'Sunscreen',mask:'Masks',body:'Body care',hair:'Hair care'}}};
const SEASONS=['spring','summer','fall','winter'],OCC={everyday:'Everyday',work:'Work',party:'Going out',formal:'Formal'};
const BEAUTY=['makeup','perfume','skincare'];
const THEMES={noir:'Noir',bordeaux:'Bordeaux',olive:'Olive',stone:'Stone'};
const LAYOUTS={rail:'Rail',index:'Grid',flatlay:'Flat lay'};

// Approximate monthly average highs and lows in °C, Jan to Dec. Used only when a live lookup is unavailable.
const CLIMATE={
 'Paris':{hi:[7,8,12,16,20,23,25,25,21,16,11,8],lo:[3,3,5,7,11,14,16,16,13,10,6,3],wet:.5,subs:['outerwear','flats','scarves'],tip:'Tailored neutrals, a good coat and flat shoes you can walk in all day.'},
 'London':{hi:[8,9,12,15,18,21,24,23,20,16,11,9],lo:[3,3,4,6,9,12,14,14,11,9,5,3],wet:.6,subs:['outerwear','boots','knits'],tip:'Layers and a trench or long coat, with shoes that can take a shower.'},
 'New York':{hi:[4,6,10,16,22,27,30,29,25,18,12,7],lo:[-3,-2,2,7,13,18,21,20,16,10,5,0],wet:.35,subs:['outerwear','boots','sneakers'],tip:'Dark basics with one sharp piece, plus comfortable shoes.'},
 'Tokyo':{hi:[10,10,14,19,23,26,30,31,27,22,17,12],lo:[1,2,5,10,15,19,23,24,21,15,9,4],wet:.35,subs:['knits','bottoms','flats'],tip:'Clean layers, longer hemlines and shoes that slip off easily.'},
 'Hong Kong':{hi:[19,19,22,26,29,31,32,31,31,28,25,21],lo:[15,15,18,21,25,27,27,27,26,24,20,16],wet:.45,subs:['dresses','tops','sneakers'],tip:'Light fabrics outdoors and a layer for strong air conditioning.'},
 'Los Angeles':{hi:[20,20,20,22,23,25,28,29,28,26,23,20],lo:[9,10,11,12,14,16,18,18,17,15,12,9],wet:.12,subs:['bottoms','sneakers','sunglasses'],tip:'Relaxed daytime pieces and a jacket after sunset.'},
 'Mexico City':{hi:[22,24,26,27,27,25,24,24,23,23,23,22],lo:[7,8,10,12,13,14,13,13,13,11,9,7],wet:.35,subs:['dresses','outerwear','flats'],tip:'Mild days and cool nights, so colour by day and a jacket for dinner.'},
 'Dubai':{hi:[24,25,29,33,38,40,41,42,39,36,31,26],lo:[14,15,18,21,25,28,30,31,28,24,20,16],wet:.04,subs:['dresses','sandals','sunglasses'],tip:'Loose, breathable pieces with shoulders and knees covered in malls and mosques.'},
 'Bali':{hi:[31,31,31,32,31,31,30,30,31,32,32,31],lo:[24,24,24,24,24,23,23,23,23,24,24,24],wet:.45,subs:['dresses','sandals','tops'],tip:'Airy dresses and sandals, with a scarf to cover up at temples.'},
 'Reykjavik':{hi:[3,3,4,7,10,13,15,14,11,7,5,3],lo:[-2,-2,-1,1,4,7,9,8,5,2,0,-2],wet:.6,subs:['outerwear','knits','boots','scarves'],tip:'Warm knits under a windproof coat, and boots with grip.'}};
