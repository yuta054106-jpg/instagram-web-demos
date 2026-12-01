const categories = {all:"すべて",sea:"魚介",field:"畑",fire:"炭火",sweet:"甘味"};
const dishes = [
  {id:"scallop", group:"sea", name:"帆立と青柚子", components:"帆立・昆布油・青柚子", description:"貝柱の端だけを炭で焼き、中央は帆立の甘さを残す。仕上げの青柚子と昆布油で潮の香りを重ねます。", photo:"scallop"},
  {id:"fish", group:"sea", name:"真鯛の炭焼き", components:"真鯛・貝の出汁・柚子", description:"皮に鱗ごと熱を通し、身をしっとり仕上げる一皿。貝出汁のソースを注ぎ、青いハーブで余韻を整えます。", photo:"fish"},
  {id:"squid", group:"sea", name:"烏賊と焦がし海苔", components:"烏賊・海苔・煎り米", description:"薄く切った烏賊に短く火を入れ、焦がし海苔を溶かした出汁へ。煎り米の香ばしさと歯触りを加えます。"},
  {id:"clam", group:"sea", name:"蛤と木の芽の椀", components:"蛤・昆布・木の芽", description:"昆布出汁に蛤の汁を重ねた澄まし椀。最後に木の芽をたたき、湯気に青い香りを立たせます。"},
  {id:"beet", group:"field", name:"灰焼きの黄ビーツ", components:"黄ビーツ・発酵クリーム・木灰の香り", description:"灰の余熱で根菜を柔らかくしてから薄く切り、乳の酸味と穏やかな燻香を添えます。", photo:"beet"},
  {id:"eggplant", group:"field", name:"白なすと麦味噌", components:"白なす・麦味噌・大葉", description:"厚く切った白なすを炭の遠火に置き、甘みが立ったところに麦味噌を塗って焼き切ります。"},
  {id:"mushroom", group:"field", name:"椎茸と山椒の土鍋飯", components:"椎茸・米・実山椒", description:"乾燥椎茸の戻し汁で炊いた米に、生の椎茸を後から混ぜます。山椒が木の香りを引き締めます。"},
  {id:"beef", group:"fire", name:"炭焼き牛と焦がし葱", components:"牛・長葱・黒味噌", description:"表面を熾火で香ばしく、中はゆっくり休ませた牛肉。葱の甘さと黒味噌を少量添えます。", photo:"beef"},
  {id:"duck", group:"fire", name:"鴨と黒すぐり", components:"鴨・黒すぐり・赤山椒", description:"皮をじわじわ焼いて脂を落とし、黒すぐりの酸味で輪郭を付けます。赤山椒をごく少量。"},
  {id:"eel", group:"fire", name:"穴子の炭焼き", components:"穴子・山葵・焼き椎茸", description:"ふっくら蒸した穴子を炭で乾かし、山葵と椎茸出汁のたれを合わせます。"},
  {id:"tea", group:"sweet", name:"焙じ茶の氷菓", components:"焙じ茶・薄焼き菓子・楓の蜜", description:"焙じ茶の冷たい甘みのあとに、薄焼き菓子の苦香と楓の蜜が残ります。", photo:"dessert"},
  {id:"pear", group:"sweet", name:"洋梨の白ワイン煮", components:"洋梨・白ワイン・白胡椒", description:"果肉を崩さない温度で穏やかに煮て、冷やして提供。白胡椒の香りが締めくくります。"}
];
const courses = [
  {id:"tide", name:"潮のはじまり", count:6, price:16500, minutes:105, menu:["scallop","clam","fish","beet","mushroom","tea"], note:"帆立、蛤の椀、鯛、土鍋飯、甘味など。魚介と出汁の輪郭を軽やかに。"},
  {id:"hearth", name:"火を囲む", count:8, price:22000, minutes:125, menu:["scallop","beet","clam","fish","beef","eggplant","mushroom","tea"], note:"帆立、灰焼きの野菜、鯛、牛、土鍋飯、氷菓など。前菜から炭火の主菜まで。"},
  {id:"afterglow", name:"余韻の夜", count:10, price:29700, minutes:150, menu:["scallop","squid","clam","beet","fish","eel","duck","mushroom","tea","pear"], note:"蛤の椀、鯛、穴子、鴨、土鍋飯、二つの甘味など。火入れと温度の対比を長く楽しむ夜。"}
];
