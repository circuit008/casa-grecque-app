# ---------------------------------------------------------------------------------------------
# IMAGES — every picture lives in YOUR Supabase Storage (public bucket "images").
#   * File names are human-readable: menu/dishes/<dish-slug>.webp, menu/categories/<slug>.webp,
#     promos/<slug>.webp, brand/...
#   * To swap a picture: Supabase dashboard -> Storage -> images -> upload a new file with the same
#     name, OR point the line below at another path. Changed paths are copied into the database
#     automatically when the backend starts (sync_menu_images in server.py).
#   * To move to another bucket/project, change IMAGES_BASE only.
# ---------------------------------------------------------------------------------------------
IMAGES_BASE = "https://cmanrpiobflbkwiqjanr.supabase.co/storage/v1/object/public/images"


def img(path: str) -> str:
    """Public URL of a file in the Supabase Storage bucket, e.g. img("menu/dishes/tzatziki.webp")."""
    return f"{IMAGES_BASE}/{path}"


# Dishes that have no photo show the Casa Grecque logo instead (same as casagrecque.ca).
LOGO_TILE = img("brand/logo-tile-no-photo.png")


MENU = [
    {
        "slug": "entrees",
        "name": "Entrées",
        "description": "Une symphonie de saveurs méditerranéennes qui éveillera vos papilles.",
        "image": img("menu/categories/entrees.webp"),
        "items": [
            {"slug": "tzatziki", "name": "Tzatziki", "description": "Notre fameux tzatziki, servi avec pain pita.", "price": 6.95, "image": img("menu/dishes/tzatziki.webp"), "popular": True},
            {"slug": "taramosalata", "name": "Taramosalata", "description": "Servie avec pain pita.", "price": 6.95, "image": img("menu/dishes/taramosalata.webp")},
            {"slug": "spanakopita", "name": "Spanakopita", "description": "Feuilleté d'épinards et fromage feta au filo croustillant.", "price": 8.95, "image": img("menu/dishes/spanakopita.webp"), "popular": True},
            {"slug": "rouleaux-grecs", "name": "Rouleaux Grecs", "description": "Deux (2) rouleaux croustillants farcis à la viande gyro et aux trois fromages, servis avec mayonnaise épicée.", "price": 9.75, "image": img("menu/dishes/rouleaux-grecs.webp")},
            {"slug": "escargots", "name": "Escargots gratinés", "description": "Ail et échalotes.", "price": 9.50, "image": img("menu/dishes/escargots.webp")},
            {"slug": "crevettes-gratinees", "name": "Crevettes à l'ail gratinées", "description": "Ail et échalotes.", "price": 10.95, "image": img("menu/dishes/crevettes-gratinees.webp")},
            {"slug": "pikilia", "name": "Pikilia", "description": "Hors d'oeuvre assortis à partager : crevettes, spanakopita, tzatziki, taramosalata, olives grecques, fromage feta, pain pita.", "price": 25.95, "image": img("menu/dishes/pikilia.webp")},
            {"slug": "calmars", "name": "Calmars", "description": "Trempette marinara et citron. Régulier 16,95 $ | Grand 26,95 $.", "price": 16.95, "image": img("menu/dishes/calmars.webp")},
            {"slug": "soupe", "name": "Soupe du jour", "description": "Préparée fraîchement chaque jour.", "price": 5.50, "image": LOGO_TILE},
            {"slug": "pain-ail", "name": "Pain à l'ail gratiné", "description": "Gratiné au four.", "price": 5.95, "image": img("menu/dishes/pain-ail.webp")},
        ],
    },
    {
        "slug": "grillades",
        "name": "Grillades",
        "description": "Servis avec salade maison, pommes de terre et riz. Viandes marinées et grillées à la perfection.",
        "image": img("menu/categories/grillades.webp"),
        "items": [
            {"slug": "brochette-poulet", "name": "Brochette de poulet", "description": "Sauce au poivre.", "price": 24.75, "image": img("menu/dishes/brochette-poulet.webp"), "popular": True},
            {"slug": "poitrine-poulet", "name": "Poitrine de poulet marinée", "description": "Sauce au poivre.", "price": 24.50, "image": img("menu/dishes/poitrine-poulet.webp")},
            {"slug": "assiette-souvlaki", "name": "Assiette de souvlaki", "description": "2 bâtonnets de souvlaki avec tzatziki. Porc 23,25 $ | Poulet 24,25 $.", "price": 23.25, "image": img("menu/dishes/assiette-souvlaki.webp"), "popular": True},
            {"slug": "medaillons-porc", "name": "Médaillons de filet de porc enroulés de bacon (3)", "description": "Sauce au poivre.", "price": 25.25, "image": img("menu/dishes/medaillons-porc.webp")},
            {"slug": "steak-casa", "name": "Steak Casa Grecque", "description": "Bifteck de flanc de bœuf mariné (9 oz), sauce au poivre.", "price": 31.75, "image": img("menu/dishes/steak-casa.webp")},
            {"slug": "brochette-filet-mignon", "name": "Brochette de filet mignon", "description": "Sauce au poivre.", "price": 42.50, "image": img("menu/dishes/brochette-filet-mignon.webp")},
            {"slug": "filet-mignon", "name": "Filet mignon (7 oz.)", "description": "Sauce au poivre.", "price": 49.95, "image": img("menu/dishes/filet-mignon.webp")},
            {"slug": "cotelettes-agneau", "name": "Côtelettes d'agneau", "description": "Sauce persillade.", "price": 32.95, "image": img("menu/dishes/cotelettes-agneau.webp")},
        ],
    },
    {
        "slug": "poissons",
        "name": "Poissons et fruits de mer",
        "description": "Servis avec salade maison, pommes de terre et riz. La fraîcheur des produits de la mer depuis plus de 40 ans.",
        "image": img("menu/categories/poissons.webp"),
        "items": [
            {"slug": "crevettes-papillon", "name": "Crevettes papillon (8)", "description": "Une spécialité de Casa ! Avec une sauce à l'ail.", "price": 32.75, "image": img("menu/dishes/crevettes-papillon.webp"), "popular": True},
            {"slug": "saumon-atlantique", "name": "Filet de saumon de l'Atlantique grillé (8 oz.)", "description": "Sauce au citron avec câpres et échalotes.", "price": 26.95, "image": img("menu/dishes/saumon-atlantique.webp")},
            {"slug": "saumon-crevettes", "name": "Filet de saumon et crevettes grillées (3)", "description": "Sauce au citron avec câpres et échalotes.", "price": 35.95, "image": img("menu/dishes/saumon-crevettes.webp")},
            {"slug": "crevettes-brochette", "name": "Crevettes grillées en brochette (8)", "description": "Sauce au citron avec câpres et échalotes.", "price": 31.50, "image": img("menu/dishes/crevettes-brochette.webp")},
            {"slug": "panga-pane", "name": "Filet de poisson panga pané", "description": "Garni de champignons sautés à l'ail, avec sauce tartare.", "price": 21.95, "image": img("menu/dishes/panga-pane.webp")},
        ],
    },
    {
        "slug": "salades",
        "name": "Salades",
        "description": "La fraîcheur et la générosité, parfaites pour un repas léger et savoureux.",
        "image": img("menu/categories/salades.webp"),
        "items": [
            {"slug": "salade-grecque", "name": "Salade grecque", "description": "Tomates, concombres, oignons rouges, poivrons verts, olives grecques et fromage feta, arrosés d'huile d'olive et d'origan.", "price": 18.95, "image": img("menu/dishes/salade-grecque.webp"), "popular": True},
            {"slug": "bol-souvlaki", "name": "Bol Casa souvlaki au poulet", "description": "Riz, salade grecque, tzatziki, 1 bâtonnet de souvlaki au poulet, pitas.", "price": 23.50, "image": img("menu/dishes/bol-souvlaki.webp")},
            {"slug": "bol-crevettes", "name": "Bol Casa aux crevettes grillées", "description": "Riz, salade grecque, tzatziki, 1 brochette de crevettes grillées (3), pitas.", "price": 23.95, "image": img("menu/dishes/bol-crevettes.webp")},
            {"slug": "cesar-poulet", "name": "Salade César au poulet grillé", "description": "Classique César avec poulet grillé.", "price": 23.50, "image": img("menu/dishes/cesar-poulet.webp")},
            {"slug": "bol-spanakopita", "name": "Bol Spanakopita", "description": "Riz, salade grecque, tzatziki, spanakopita, pitas.", "price": 22.50, "image": img("menu/dishes/bol-spanakopita.webp")},
        ],
    },
    {
        "slug": "pates",
        "name": "Pâtes",
        "description": "Gratinées au four. Incluant salade maison.",
        "image": img("menu/categories/pates.webp"),
        "items": [
            {"slug": "spaghetti", "name": "Spaghetti, sauce à la viande", "description": "Gratiné au four, incluant salade maison.", "price": 20.95, "image": LOGO_TILE},
            {"slug": "lasagne", "name": "Lasagne, sauce à la viande", "description": "Gratinée au four, incluant salade maison.", "price": 21.50, "image": LOGO_TILE},
            {"slug": "cannellonis", "name": "Cannellonis aux trois fromages", "description": "Garnis de sauce tomate.", "price": 22.95, "image": img("menu/dishes/cannellonis.webp")},
            {"slug": "poulet-parmesan", "name": "Poulet parmesan", "description": "Poitrine de poulet grillée, servie avec spaghetti, garnis de sauce tomate.", "price": 27.95, "image": LOGO_TILE, "popular": True},
        ],
    },
    {
        "slug": "duos",
        "name": "Duos terre et mer",
        "description": "Servis avec salade maison, pommes de terre, riz et sauce d'accompagnement.",
        "image": img("menu/categories/duos.webp"),
        "items": [
            {"slug": "duo-filet-mignon", "name": "Filet mignon (7 oz.) et crevettes papillon (3)", "description": "Avec sauce au poivre et à l'ail.", "price": 57.50, "image": img("menu/dishes/duo-filet-mignon.webp")},
            {"slug": "duo-medaillons", "name": "Médaillons de filet de porc enroulés de bacon (3) et crevettes papillon (3)", "description": "Avec sauce au poivre et à l'ail.", "price": 34.75, "image": img("menu/dishes/duo-medaillons.webp")},
            {"slug": "duo-steak-casa", "name": "Steak Casa (7 oz.) et crevettes papillon (3)", "description": "Avec sauce au poivre et à l'ail.", "price": 37.25, "image": img("menu/dishes/duo-steak-casa.webp"), "popular": True},
            {"slug": "duo-poulet", "name": "Poitrine de poulet et crevettes papillon (3)", "description": "Avec sauce au poivre et à l'ail.", "price": 33.50, "image": img("menu/dishes/duo-poulet.webp")},
        ],
    },
    {
        "slug": "partager",
        "name": "Assiettes à partager",
        "description": "Pour 2 personnes. Servis avec salade maison, pommes de terre et riz.",
        "image": img("menu/categories/partager.webp"),
        "items": [
            {"slug": "partager-classique", "name": "Classique", "description": "Poitrine de poulet marinée, médaillons de filet de porc enroulés de bacon (4) et crevettes papillon (6).", "price": 63.95, "image": img("menu/dishes/partager-classique.webp"), "popular": True},
            {"slug": "partager-festin", "name": "Festin de brochettes", "description": "Brochettes de filet mignon, poulet et crevettes grillées (4).", "price": 74.95, "image": img("menu/dishes/partager-festin.webp")},
        ],
    },
    {
        "slug": "desserts",
        "name": "Desserts",
        "description": "Terminez votre repas en beauté avec nos desserts irrésistibles.",
        "image": img("menu/categories/desserts.webp"),
        "items": [
            {"slug": "baklava", "name": "Baklava", "description": "La douceur grecque traditionnelle.", "price": 5.75, "image": img("menu/dishes/baklava.webp"), "popular": True},
            {"slug": "gateau-chocolat", "name": "L'ultime gâteau au chocolat", "description": "Pour les vrais amateurs de chocolat.", "price": 8.75, "image": img("menu/dishes/gateau-chocolat.webp")},
            {"slug": "creme-brulee", "name": "Crème brûlée", "description": "Classique à la vanille, croûte caramélisée.", "price": 8.25, "image": img("menu/dishes/creme-brulee.webp")},
            {"slug": "mousse-chocolat", "name": "Gâteau mousse chocolat au lait", "description": "Léger et onctueux.", "price": 8.95, "image": img("menu/dishes/mousse-chocolat.webp")},
            {"slug": "croustade-pommes", "name": "Croustade aux pommes chaude à la Mode", "description": "Servie chaude.", "price": 9.25, "image": img("menu/dishes/croustade-pommes.webp")},
            {"slug": "gateau-carotte", "name": "Gâteau au fromage, carotte et caramel", "description": "Généreux et réconfortant.", "price": 9.75, "image": img("menu/dishes/gateau-carotte.webp")},
            {"slug": "gateau-fruits", "name": "Gâteau fromage aux fruits des champs", "description": "Fraîcheur fruitée.", "price": 9.75, "image": img("menu/dishes/gateau-fruits.webp")},
        ],
    },
    {
        "slug": "enfants",
        "name": "Repas pour enfants",
        "description": "Pour les 12 ans et moins. Chaque repas inclut un choix de boisson et de crème glacée.",
        "image": img("menu/categories/enfants.webp"),
        "items": [
            {"slug": "enfant-hamburger", "name": "Hamburger au bœuf (AAA)", "description": "Avec un choix de frites, riz ou salade maison.", "price": 9.95, "image": LOGO_TILE},
            {"slug": "enfant-poisson-pane", "name": "Filet de poisson pané avec sauce tartare", "description": "Avec un choix de frites, riz ou salade maison.", "price": 9.95, "image": LOGO_TILE},
            {"slug": "enfant-souvlaki", "name": "Souvlaki au poulet ou au porc", "description": "Avec un choix de frites, riz ou salade maison.", "price": 9.95, "image": img("menu/dishes/enfant-souvlaki.webp"), "popular": True},
            {"slug": "enfant-filets-poulet", "name": "Filets de poulet panés", "description": "Avec un choix de frites, riz ou salade maison.", "price": 9.95, "image": img("menu/dishes/enfant-filets-poulet.webp")},
            {"slug": "enfant-spaghetti", "name": "Spaghetti, sauce à la viande, gratiné au four", "description": "Gratiné au four.", "price": 9.95, "image": LOGO_TILE},
            {"slug": "enfant-aiglefin", "name": "Filets d'aiglefin panés", "description": "Avec un choix de frites, riz ou salade maison.", "price": 9.95, "image": LOGO_TILE},
        ],
    },
    {
        "slug": "midi",
        "name": "Menu midi",
        "description": "Incluant soupe du jour et café ou thé. Offert de 11 h à 15 h dans les restaurants participants.",
        "image": img("menu/categories/midi.webp"),
        "items": [
            {"slug": "midi-burger", "name": "Burger Casa Grecque", "description": "Galette de bœuf AAA sur pain brioche à l'origan avec laitue, tomate, oignon.", "price": 19.95, "image": LOGO_TILE, "popular": True},
            {"slug": "midi-spaghetti", "name": "Spaghetti sauce à la viande", "description": "Servi avec la salade maison.", "price": 13.95, "image": LOGO_TILE},
            {"slug": "midi-souvlaki", "name": "Assiette souvlaki midi", "description": "Bâtonnet de souvlaki avec tzatziki. Porc 16,95 $ | Poulet 17,95 $.", "price": 16.95, "image": LOGO_TILE},
            {"slug": "midi-fish-chips", "name": "« Fish 'n chips »", "description": "Filets de poisson en panure avec sauce tartare.", "price": 19.25, "image": img("menu/dishes/midi-fish-chips.webp")},
            {"slug": "midi-steak-hache", "name": "Steak haché grillé", "description": "Bœuf AAA haché assaisonné d'épices grecques avec sauce aux champignons.", "price": 19.95, "image": LOGO_TILE},
            {"slug": "midi-spanakopita", "name": "Assiette spanakopita", "description": "Feuilleté d'épinards et fromage feta au filo croustillant avec tzatziki.", "price": 15.75, "image": LOGO_TILE},
            {"slug": "midi-filets-poulet", "name": "Filets de poulet panés (3)", "description": "Tendres de poulet en panure croustillante avec sauce au poivre.", "price": 16.95, "image": LOGO_TILE},
            {"slug": "midi-medaillons", "name": "Médaillons de Porc (2)", "description": "Enroulés de bacon avec sauce au poivre.", "price": 19.25, "image": LOGO_TILE},
            {"slug": "midi-crevettes", "name": "Crevettes papillon midi", "description": "4 crevettes papillon géantes avec sauce à l'ail.", "price": 20.95, "image": LOGO_TILE},
        ],
    },
    {
        "slug": "boissons",
        "name": "Boissons",
        "description": "Mocktails, cafés et classiques pour compléter votre expérience Casa.",
        "image": img("menu/categories/boissons.webp"),
        "items": [
            {"slug": "sangria-mocktail", "name": "Sangria – Mocktail", "description": "Rafraîchissante et fruitée.", "price": 6.75, "image": img("menu/dishes/sangria-mocktail.webp"), "popular": True},
            {"slug": "spritz-mocktail", "name": "Spritz – Mocktail", "description": "Pétillant sans alcool.", "price": 7.25, "image": img("menu/dishes/spritz-mocktail.webp")},
            {"slug": "mykonos-cooler", "name": "Mykonos Cooler – Mocktail", "description": "Une touche méditerranéenne.", "price": 6.95, "image": LOGO_TILE},
            {"slug": "mezze-ceasar", "name": "Mezze Céasar – Mocktail", "description": "Le classique, version Casa.", "price": 7.95, "image": LOGO_TILE},
            {"slug": "heineken-0", "name": "Heineken 0.0 (sans alcool)", "description": "Sans alcool.", "price": 7.50, "image": img("menu/dishes/heineken-0.webp")},
            {"slug": "boisson-gazeuse", "name": "Boisson gazeuse / Eau de source gazéifiée (355 ml)", "description": "", "price": 3.75, "image": img("menu/dishes/boisson-gazeuse.webp")},
            {"slug": "cafe-filtre", "name": "Café filtre (régulier ou décaféiné)", "description": "", "price": 3.50, "image": LOGO_TILE},
            {"slug": "cappuccino", "name": "Cappuccino", "description": "", "price": 5.25, "image": LOGO_TILE},
            {"slug": "espresso", "name": "Café espresso", "description": "Simple 3,75 $ | Double 5,50 $.", "price": 3.75, "image": LOGO_TILE},
            {"slug": "cafe-au-lait", "name": "Café au lait", "description": "", "price": 5.75, "image": LOGO_TILE},
            {"slug": "espresso-macchiato", "name": "Espresso macchiato", "description": "", "price": 4.25, "image": LOGO_TILE},
            {"slug": "the-tisane", "name": "Thé ou tisane", "description": "", "price": 3.50, "image": LOGO_TILE},
        ],
    },
]

# "Offres du moment" cards — pictures in Storage folder promos/
PROMOS = [
    {"slug": "byow", "title": "Apportez votre vin ou bière", "description": "Et profitez d'un merveilleux repas avec les amis et la famille!", "image": img("promos/byow.png"), "tag": "Toujours"},
    {"slug": "duo-pates", "title": "Pour une durée limitée", "description": "Duo de pâtes à découvrir en restaurant ou pour emporter.", "image": img("promos/duo-pates.webp"), "tag": "Durée limitée"},
    {"slug": "menu-midi", "title": "Menu midi", "description": "Des classiques Casa à prix doux, de 11 h à 15 h dans les restaurants participants.", "image": img("promos/menu-midi.webp"), "tag": "11 h – 15 h"},
    {"slug": "enfants", "title": "Repas pour enfants", "description": "Un menu pensé pour les petits amateurs de cuisine grecque.", "image": img("promos/enfants.webp"), "tag": "Famille"},
]

GIFT_CARD_AMOUNTS = [25, 50, 75, 100]

CATERING = [
    {
        "slug": "entrees",
        "name": "Nos Entrées",
        "items": [
            {"slug": "cat-spanakopitas", "name": "Spanakopitas", "description": "10 demi portions. Feuilleté d'épinards et fromage feta au filo croustillant.", "price": 40.00},
            {"slug": "cat-tzatziki-pita", "name": "Tzatziki et pains pita (3)", "description": "12 oz. Trempette de yogourt, concombre et ail, servie avec 24 pointes de pains pita et des olives Kalamata.", "price": 15.00},
            {"slug": "cat-taramosalata", "name": "Taramosolata et pains pita (3)", "description": "12 oz. Trempette typique de la cuisine grecque, servie avec 24 pointes de pain pita et des olives Kalamata.", "price": 16.00},
            {"slug": "cat-fromage-feta", "name": "Fromage féta", "description": "10 morceaux de 2 oz. Huile d'olive, origan, olives Kalamata et piments rouges marinés.", "price": 35.00},
            {"slug": "cat-rouleaux", "name": "Rouleaux grecques", "description": "10 rouleaux, 8 oz mayonnaise épicée.", "price": 42.00},
        ],
    },
    {
        "slug": "salades",
        "name": "Nos Salades",
        "items": [
            {"slug": "cat-salade-maison", "name": "Salade maison Casa", "description": "Mélange de laitue romaine, chou rouge et légumes frais, vinaigrette maison.", "price": 25.00},
            {"slug": "cat-salade-cesar", "name": "Salade César", "description": "Laitue romaine, croutons, parmesan et bacon émietté, vinaigrette César.", "price": 35.00},
            {"slug": "cat-salade-grecque", "name": "Salade Grecque", "description": "Tomates, concombres, oignons rouges, poivrons verts, olives Kalamata, feta, huile d'olive et origan.", "price": 45.00},
        ],
    },
    {
        "slug": "grillades",
        "name": "Nos Fameuses Grillades",
        "items": [
            {"slug": "cat-souvlaki-porc", "name": "Souvlaki de porc et Tzatziki", "description": "10 bâtonnets. Sur riz Casa (24 oz) avec tzatziki (8 oz).", "price": 89.00},
            {"slug": "cat-souvlaki-poulet", "name": "Souvlaki poulet et Tzatziki", "description": "10 bâtonnets. Sur riz Casa (24 oz) avec tzatziki (8 oz).", "price": 99.00},
            {"slug": "cat-medaillons", "name": "Médaillons de filet de porc enroulés de bacon", "description": "20 mcx, 60 oz. Sur riz Casa (24 oz) avec sauce au poivre (8 oz).", "price": 115.00},
            {"slug": "cat-steak-casa", "name": "Steak Casa en sauce au poivre", "description": "20 tranches, 60 oz. Languettes de bœuf grillées, sauce au poivre (16 oz).", "price": 189.00},
            {"slug": "cat-brochettes-poulet", "name": "Brochettes de poulet", "description": "12 demi brochettes, 80 oz. Sur riz Casa (24 oz) avec tzatziki (8 oz).", "price": 119.00},
            {"slug": "cat-poitrines", "name": "Poitrines de poulet marinées", "description": "12 demi poitrines, 96 oz. Sur riz Casa (24 oz) avec sauce au poivre (8 oz).", "price": 109.00},
            {"slug": "cat-gyro", "name": "Gyro", "description": "800 gr. Sur riz Casa (24 oz) avec tzatziki (8 oz).", "price": 60.00},
        ],
    },
    {
        "slug": "poissons",
        "name": "Poissons et Fruits de Mer",
        "items": [
            {"slug": "cat-saumon", "name": "Filets de Saumon de l'Atlantique grillé", "description": "10 filets de 4 oz. Sur riz Casa (24 oz), sauce citronnée aux câpres (8 oz).", "price": 99.00},
            {"slug": "cat-crevettes-papillon", "name": "Nos célèbres crevettes papillons", "description": "24 mcx. Sur riz Casa (24 oz) avec sauce à l'ail (8 oz).", "price": 105.00},
            {"slug": "cat-crevettes-grillees", "name": "Crevettes grillées", "description": "12 brochettes de 2 crevettes. Sur riz Casa (24 oz), sauce citronnée et à l'ail (8 oz).", "price": 105.00},
        ],
    },
    {
        "slug": "forfaits",
        "name": "Forfaits",
        "items": [
            {"slug": "cat-duo-taverna", "name": "Le duo taverna", "description": "20 médaillons de porc, 10 souvlakis de poulet, 48 oz riz Casa, 20 quartiers de patates, 38 oz salade, sauces.", "price": 225.00},
            {"slug": "cat-duo-poulet-saumon", "name": "Le duo poulet et saumon", "description": "12 demi-poitrines, 10 saumons 4 oz, 24 oz riz, 20 quartiers patates, 15 oz salade, sauces.", "price": 230.00},
            {"slug": "cat-duo-poulet-crevettes", "name": "Le duo poulet et crevettes", "description": "12 poulets marinés 4 oz, 24 crevettes papillons, 48 oz riz, 20 quartiers patates, 38 oz salade, sauces.", "price": 260.00},
            {"slug": "cat-duo-steak-poulet", "name": "Le duo steak et poulet", "description": "20 languettes de steak Casa, 12 poulets marinés, 24 oz riz, 20 quartiers patates, 38 oz salade, sauce.", "price": 299.00},
            {"slug": "cat-trio-terre-mer", "name": "Le trio terre et mer", "description": "12 poulets, 20 médaillons de porc, 10 saumons, 72 oz riz, 20 quartiers patates, 38 oz salade, sauces.", "price": 345.00},
            {"slug": "cat-trio-classiques", "name": "Le trio des classiques Casa", "description": "20 languettes de steak, 24 crevettes papillons, 12 poulets, 48 oz riz, 20 quartiers patates, 38 oz salade, sauces.", "price": 375.00},
        ],
    },
    {
        "slug": "extras",
        "name": "Extras et Breuvages",
        "items": [
            {"slug": "cat-sauce-poivre", "name": "Sauce au poivre", "description": "8 oz.", "price": 6.00},
            {"slug": "cat-sauce-ail", "name": "Sauce à l'ail", "description": "8 oz.", "price": 8.00},
            {"slug": "cat-pains-pita", "name": "Pains pitas", "description": "5 pains pitas entiers grillés.", "price": 9.00},
            {"slug": "cat-riz", "name": "Riz Casa", "description": "40 oz, 10 portions.", "price": 19.00},
            {"slug": "cat-patates", "name": "Patates Casa", "description": "20 quartiers de pommes de terre.", "price": 18.00},
            {"slug": "cat-dessert", "name": "Dessert au choix du chef", "description": "10 portions.", "price": 34.00},
            {"slug": "cat-pepsi", "name": "Pepsi / Pepsi Diète / 7 Up / Montellier", "description": "355 ml.", "price": 2.95},
        ],
    },
]

LOCATIONS = [
    {
        "slug": "montreal-sherbrooke",
        "city": "Montréal (Sherbrooke Est)",
        "address": "5787 Rue Sherbrooke E, Montréal, QC, H1N 3R5",
        "phone": "(514) 899-5373",
        "hours": "Mar-Ven 15-21; Sam-Dim 12-21; Lun ferme",
    },
]

UNAVAILABLE_LOCATIONS = [
    {"slug": "montreal-plateau", "city": "Montréal (Plateau)"},
    {"slug": "laval", "city": "Laval"},
    {"slug": "quebec", "city": "Québec"},
    {"slug": "longueuil", "city": "Longueuil"},
]
