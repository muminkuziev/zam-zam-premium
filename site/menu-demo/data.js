/* DEMO DATA — placeholder dishes, prices and stock photos (Unsplash License).
   Not the real Zam-Zam menu. Replace with the owner's dishes and photos. */
window.ZZ_DEMO = (() => {
  const U = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=72`;
  const P = (slug, name, id) => ({ page: `https://unsplash.com/photos/${slug}?utm_source=zamzam_demo&utm_medium=referral`, name, id });

  const photos = {
    plov1:   P("pwFCqIdUe8w", "otabek xatipov", "1671048116858-e8ef69175b2d"),
    plov2:   P("a85Px4ZCSK4", "otabek xatipov", "1671048116810-6f885b2b35a5"),
    plov3:   P("xwjBXDgpGF8", "Zulfugar Karimov", "1785571903568-f53fcff99181"),
    plov4:   P("zmm--Wl0mrU", "Collab Media", "1641893728260-19493532d6b9"),
    lagman:  P("21CjOtcBHRs", "tommao wang", "1786631490565-d89db5cbe995"),
    shash1:  P("schAGL1WcC0", "Julia Zyablova", "1597354060917-2c56d7467f73"),
    shash2:  P("Z0XReHpvFQA", "Alona D", "1747253255646-3bffa4565a7a"),
    shash3:  P("xlf1tNGcBH0", "Janet Ganbold", "1722571994091-8547420bbc4c"),
    kabob:   P("T5E30TIJpxA", "Oleg Moroz", "1612690194179-65e8a2bdc470"),
    somsa1:  P("vbIeoVJfl7M", "Bernd Dittrich", "1791601033782-bcfcd9046288"),
    somsa2:  P("6hMFtsD2up4", "Tamara Malaniy", "1616895428423-3b19cdbc8943"),
    koksom:  P("evnyWjzPvtU", "Far Chinberdiev", "1784408513255-a5d844431bdd"),
    manti1:  P("VdcAnwXHr9U", "Tamara Malaniy", "1616895427217-5318221a3e79"),
    manti2:  P("k5RTEtKyh1U", "Umut Hasanoglu", "1783699373378-4232eab55fba"),
    salad1:  P("vjPS5djur20", "Collab Media", "1641919062245-98117fd30791"),
    salad2:  P("NJJC6s9F2yI", "Collab Media", "1641919105784-f0838a756e58"),
    salad3:  P("-AOuTiWvQ-I", "Alina Chernysheva", "1580982485377-e8206f61dae8"),
    non1:    P("rXPKelZmS_Q", "Evgeny Matveev", "1672478694242-f95b5a4b21ab"),
    non2:    P("iJmoo8Hct0U", "Joel Heard", "1699438998191-6d164a8716c3"),
    tea:     P("DJ5qKbxrEHQ", "Sergey N", "1674749232554-2ac15ced3954"),
    fruitea: P("DyndLuY1rII", "Tetiana Shyshkina", "1590006994358-8c434297f516"),
    kompot:  P("lQ1yDpwpZU0", "Sara Cervera", "1581705168693-3b739922afa5"),
    lemon:   P("0pKRP4cvPGg", "Zhang liven", "1673878651517-9d6f621f5eb4")
  };

  const cats = [
    { id: "osh", name: "Osh", icon: "🍚" },
    { id: "shashlik", name: "Shashlik", icon: "🔥" },
    { id: "somsa", name: "Somsa va manti", icon: "🥟" },
    { id: "salat", name: "Salatlar", icon: "🥗" },
    { id: "non", name: "Non", icon: "🫓" },
    { id: "ichimlik", name: "Ichimliklar", icon: "🫖" }
  ];

  // d = dish: id, cat, name, desc, price (zł), weight, time, ingredients, photo key, tags
  const dishes = [
    { id: "toy-oshi", cat: "osh", name: "To‘y oshi", desc: "Qozonda damlangan devzira guruch, sariq sabzi va yumshoq qo‘y go‘shti.", price: 46, weight: "450 g", time: "15 daq", ing: ["Devzira guruch", "Qo‘y go‘shti", "Sariq sabzi", "No‘xat", "Bedana tuxumi", "Zira"], ph: "plov1", tags: ["Eng ko‘p buyurtma"], chef: "Har kuni ertalab katta qozonda" },
    { id: "samarqand-oshi", cat: "osh", name: "Samarqand oshi", desc: "Qavat-qavat solingan go‘sht va sabzi, ustidan bosh sarimsoq.", price: 48, weight: "450 g", time: "15 daq", ing: ["Guruch", "Mol go‘shti", "Sabzi", "Sarimsoq", "Zira"], ph: "plov2", tags: [] },
    { id: "xiva-oshi", cat: "osh", name: "Bayram oshi", desc: "Mayiz va bedana tuxumi bilan bayramona osh.", price: 52, weight: "500 g", time: "15 daq", ing: ["Guruch", "Qo‘y go‘shti", "Mayiz", "Bedana tuxumi", "Sabzi"], ph: "plov3", tags: ["Yangi"] },
    { id: "choyxona-oshi", cat: "osh", name: "Choyxona oshi", desc: "Ikki kishilik lagan, achchiq-chuchuk salat bilan.", price: 89, weight: "900 g", time: "20 daq", ing: ["Guruch", "Mol go‘shti", "Sabzi", "Ziravorlar", "Salat"], ph: "plov4", tags: ["2 kishilik"] },
    { id: "lagmon", cat: "osh", name: "Qovurma lag‘mon", desc: "Qo‘lda cho‘zilgan lag‘mon, go‘sht va sabzavotlar bilan qovurilgan.", price: 42, weight: "400 g", time: "20 daq", ing: ["Qo‘lda cho‘zilgan xamir", "Mol go‘shti", "Bulg‘or qalampiri", "Piyoz", "Ko‘katlar"], ph: "lagman", tags: ["Achchiq"] },

    { id: "qoy-shashlik", cat: "shashlik", name: "Qo‘y go‘shti shashlik", desc: "Ko‘mirda pishirilgan suvli qo‘y go‘shti, piyoz va sumax bilan.", price: 19, unit: "1 six", weight: "180 g", time: "20 daq", ing: ["Qo‘y go‘shti", "Dumba", "Piyoz", "Sumax", "Zira"], ph: "shash1", tags: ["Eng ko‘p buyurtma"], chef: "Faqat ko‘mirda, ochiq olovda" },
    { id: "mol-shashlik", cat: "shashlik", name: "Mol go‘shti shashlik", desc: "Marinadlangan mol go‘shti, ko‘mir ustida.", price: 18, unit: "1 six", weight: "180 g", time: "20 daq", ing: ["Mol go‘shti", "Piyoz", "Qora murch", "Zira"], ph: "shash2", tags: [] },
    { id: "tovuq-shashlik", cat: "shashlik", name: "Tovuq shashlik", desc: "Yumshoq tovuq soni, limon va ziravorlarda.", price: 15, unit: "1 six", weight: "180 g", time: "15 daq", ing: ["Tovuq soni", "Limon", "Paprika", "Sarimsoq"], ph: "shash3", tags: [] },
    { id: "qozon-kabob", cat: "shashlik", name: "Qozon kabob", desc: "Qozonda qovurilgan go‘sht va kartoshka, ko‘katlar bilan.", price: 49, weight: "450 g", time: "25 daq", ing: ["Qo‘y go‘shti", "Kartoshka", "Piyoz", "Ko‘katlar"], ph: "kabob", tags: [] },

    { id: "tandir-somsa", cat: "somsa", name: "Tandir somsa", desc: "Tandirda yopilgan qatlamali somsa, go‘sht va piyoz bilan.", price: 14, unit: "1 dona", weight: "200 g", time: "10 daq", ing: ["Qatlamali xamir", "Qo‘y go‘shti", "Dumba", "Piyoz", "Zira"], ph: "somsa1", tags: ["Issiq"], chef: "Tandirdan to‘g‘ri dasturxonga" },
    { id: "uchburchak-somsa", cat: "somsa", name: "Go‘shtli somsa", desc: "Uchburchak somsa, ichi suvli go‘sht.", price: 12, unit: "1 dona", weight: "180 g", time: "10 daq", ing: ["Xamir", "Mol go‘shti", "Piyoz", "Kunjut"], ph: "somsa2", tags: [] },
    { id: "kok-somsa", cat: "somsa", name: "Ko‘k somsa", desc: "Bahor ko‘katlari bilan yengil somsa.", price: 11, unit: "1 dona", weight: "160 g", time: "10 daq", ing: ["Xamir", "Ismaloq", "Shivit", "Ko‘k piyoz"], ph: "koksom", tags: ["Vegetarian"] },
    { id: "manti", cat: "somsa", name: "Manti", desc: "Bug‘da pishgan manti, qatiq va qalampir bilan.", price: 38, unit: "5 dona", weight: "400 g", time: "25 daq", ing: ["Xamir", "Qo‘y go‘shti", "Piyoz", "Qatiq"], ph: "manti1", tags: [], chef: "Har bir manti qo‘lda tugiladi" },
    { id: "qaymoqli-manti", cat: "somsa", name: "Qaymoqli manti", desc: "Mayda manti, qaymoq va qizil qalampir yog‘i bilan.", price: 40, unit: "1 porsiya", weight: "380 g", time: "25 daq", ing: ["Xamir", "Mol go‘shti", "Qaymoq", "Qizil qalampir"], ph: "manti2", tags: ["Yangi"] },

    { id: "issiq-salat", cat: "salat", name: "Issiq sabzavot salati", desc: "Qovurilgan baqlajon, qalampir va ko‘katlar.", price: 26, weight: "250 g", time: "10 daq", ing: ["Baqlajon", "Bulg‘or qalampiri", "Pomidor", "Sarimsoq", "Ko‘katlar"], ph: "salad1", tags: [] },
    { id: "achchiq-chuchuk", cat: "salat", name: "Achchiq-chuchuk", desc: "Pomidor, bodring va ko‘katlar — osh uchun eng yaxshi hamroh.", price: 18, weight: "250 g", time: "5 daq", ing: ["Pomidor", "Bodring", "Piyoz", "Ko‘katlar"], ph: "salad2", tags: ["Vegetarian"] },
    { id: "bahor-salati", cat: "salat", name: "Bahor salati", desc: "Yangi bodring, pomidor, karam va ko‘katlar.", price: 19, weight: "250 g", time: "5 daq", ing: ["Bodring", "Pomidor", "Karam", "Ko‘katlar", "Zaytun moyi"], ph: "salad3", tags: ["Vegetarian"] },

    { id: "patir", cat: "non", name: "Patir non", desc: "Sariyog‘li qatlamali patir, tandirdan.", price: 12, unit: "1 dona", weight: "350 g", time: "—", ing: ["Un", "Sariyog‘", "Sut", "Sedana"], ph: "non1", tags: [] },
    { id: "tandir-non", cat: "non", name: "Tandir non", desc: "An’anaviy o‘zbek noni.", price: 8, unit: "1 dona", weight: "300 g", time: "—", ing: ["Un", "Xamirturush", "Sedana"], ph: "non2", tags: [] },

    { id: "kok-choy", cat: "ichimlik", name: "Ko‘k choy", desc: "Choynakda, piyolalar bilan.", price: 12, unit: "choynak", weight: "800 ml", time: "5 daq", ing: ["Ko‘k choy", "Issiq suv"], ph: "tea", tags: [] },
    { id: "mevali-choy", cat: "ichimlik", name: "Mevali choy", desc: "Yangi mevalar va yalpiz bilan.", price: 19, unit: "choynak", weight: "800 ml", time: "5 daq", ing: ["Mevalar", "Yalpiz", "Asal"], ph: "fruitea", tags: [] },
    { id: "kompot", cat: "ichimlik", name: "Uy kompoti", desc: "Quritilgan mevalardan, sovuq.", price: 10, unit: "stakan", weight: "300 ml", time: "—", ing: ["O‘rik", "Olcha", "Olma"], ph: "kompot", tags: [] },
    { id: "limonad", cat: "ichimlik", name: "Uy limonadi", desc: "Limon, yalpiz va tarxun bilan.", price: 22, unit: "1 l", weight: "1 l", time: "5 daq", ing: ["Limon", "Yalpiz", "Tarxun", "Muz"], ph: "lemon", tags: [] }
  ];

  const chefPicks = ["toy-oshi", "qoy-shashlik", "tandir-somsa", "manti"];
  return { U, photos, cats, dishes, chefPicks };
})();
