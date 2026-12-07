/* Données des modes de jeu : thèmes (mode 1) et mots à découper (mode 2) */
(function (root) {
  // Mode 1 : deux mots sont associés s'ils partagent un thème ou une expression
  const THEMES = [
    "Petit-déjeuner|café,thé,lait,pain,beurre,confiture,croissant,tartine,miel,céréales,jus",
    "Plage|sable,vague,parasol,maillot,serviette,crème,coquille,mer,soleil,seau,bronzage",
    "Mer|vague,bateau,poisson,sel,voile,phare,marin,crabe,ancre,port,algue,mouette",
    "École|cahier,stylo,cartable,maître,classe,tableau,règle,gomme,récré,devoir,cantine",
    "Cuisine|casserole,poêle,couteau,four,assiette,évier,tablier,recette,cuillère,louche,fouet",
    "Hiver|neige,gant,écharpe,bonnet,glace,luge,froid,sapin,manteau,cheminée,verglas",
    "Jardin|fleur,arbre,tondeuse,râteau,pelle,graine,rose,arrosoir,potager,herbe,jardinier",
    "Forêt|arbre,cèpe,feuille,renard,cerf,sentier,mousse,chêne,bûcheron,loup,écureuil",
    "Ferme|vache,cochon,poule,tracteur,grange,foin,lait,œuf,cheval,paysan,coq",
    "Cirque|clown,chapiteau,trapèze,lion,jongleur,magicien,piste,acrobate,nez,chapeau,funambule",
    "Cinéma|acteur,film,écran,popcorn,salle,caméra,scénario,affiche,séance,rôle,clap",
    "Musique|guitare,piano,note,chanson,concert,violon,rythme,batterie,chanteur,micro,flûte",
    "Football|ballon,but,arbitre,maillot,gardien,stade,penalty,corner,match,crampon,sifflet",
    "Hôpital|médecin,infirmier,malade,lit,piqûre,pilule,remède,urgence,bandage,opération,docteur",
    "Voyage|valise,avion,passeport,billet,hôtel,train,gare,carte,aéroport,guide,touriste",
    "Bureau|agenda,écran,réunion,patron,dossier,clavier,stylo,téléphone,chaise,souris,classeur",
    "Ville|rue,bus,trottoir,feu,immeuble,place,magasin,métro,pont,taxi,mairie",
    "Fête|gâteau,bougie,cadeau,ballon,musique,danse,invité,confetti,champagne,chapeau,guirlande",
    "Météo|nuage,orage,éclair,parapluie,pluie,tonnerre,vent,brume,flaque,soleil,neige",
    "Espace|étoile,lune,fusée,planète,alien,comète,soleil,galaxie,satellite,télescope,orbite",
    "Moyen Âge|roi,reine,chevalier,épée,dragon,tour,donjon,couronne,armure,princesse,château",
    "Pirates|bateau,trésor,carte,perroquet,île,drapeau,sabre,capitaine,tempête,coffre,boussole",
    "Pâtisserie|farine,sucre,œuf,chocolat,crème,tarte,beurre,four,gâteau,levure,fouet",
    "Montagne|sommet,neige,randonnée,sentier,glacier,refuge,cabane,chamois,altitude,piolet,sapin",
    "Camping|tente,sac,feu,lampe,sentier,forêt,duvet,allumette,lac,caravane,boussole",
    "Sport|course,vélo,muscle,maillot,piscine,sueur,ballon,chrono,médaille,coach,tennis",
    "Vêtements|chemise,pantalon,robe,collant,chapeau,manteau,gant,jupe,écharpe,chaussure,bonnet",
    "Maison|porte,fenêtre,toit,escalier,cheminée,salon,cuisine,cave,grenier,balcon,jardin",
    "Animaux|chat,chien,poisson,hamster,laisse,niche,croquette,caresse,perroquet,lapin,souris",
    "Repas|assiette,verre,nappe,entrée,dessert,pain,vin,plat,serviette,couteau,fromage",
    "Fruits|pomme,poire,carotte,salade,tomate,cerise,fraise,citron,banane,raisin,melon",
    "Nuit|lune,étoile,lit,rêve,pyjama,sommeil,oreiller,veilleuse,hibou,dodo,couette",
    "Police|policier,voleur,prison,menottes,enquête,sirène,uniforme,témoin,indice,détective,alarme",
    "Pompiers|casque,échelle,sirène,incendie,lance,camion,feu,fumée,courage,uniforme,alarme",
    "Peinture|pinceau,toile,couleur,palette,artiste,musée,tableau,chevalet,atelier,peintre,rose",
    "Pêche|canne,poisson,hameçon,rivière,appât,filet,bateau,lac,patience,pêcheur,moulinet",
    "Magie|baguette,sorcière,potion,chapeau,lapin,cartes,sort,magicien,formule,balai,grimoire"
  ];

  // Expressions et duos classiques : "mot:partenaire1,partenaire2,..."
  const PAIRS = [
    "feu:rouge,vert,camp,joie,artifice,bois",
    "sel:poivre,mer,beurre,sucre",
    "pain:beurre,fromage,vin,confiture",
    "chaud:froid,soleil,café,feu",
    "noir:blanc,nuit,café",
    "jour:nuit,soleil",
    "terre:mer,ciel,pomme,ver",
    "chat:souris,chien,lait,poisson",
    "chien:os,laisse,chat,niche",
    "lapin:carotte,chapeau,magicien",
    "singe:banane,arbre,cirque",
    "ours:miel,forêt,neige,hiver",
    "abeille:miel,fleur,ruche",
    "vache:lait,pré,ferme",
    "poule:œuf,coq,ferme",
    "fromage:vin,pain,souris",
    "thé:citron,sucre,tasse",
    "café:sucre,tasse,croissant",
    "pluie:parapluie,nuage,flaque",
    "neige:bonhomme,ski,luge",
    "ski:neige,montagne,piste",
    "tasse:thé,café,soucoupe",
    "clé:serrure,porte",
    "lit:oreiller,couette,nuit",
    "clown:nez,cirque,rire",
    "roi:couronne,reine,trône"
  ];

  // Mode 2 : mots complets ; tout découpage en deux fragments (2 lettres minimum) est possible
  const WORDS = `
REPORTER EMPORTER IMPORTER EXPORTER SUPPORTER TRANSPORTER DÉPORTER APPORTER COMPORTER RAPPORTER REMPORTER
RETENIR CONTENIR MAINTENIR SOUTENIR OBTENIR DÉTENIR ENTRETENIR ABSTENIR
REVENIR DEVENIR PRÉVENIR PROVENIR SURVENIR CONVENIR INTERVENIR SOUVENIR PARVENIR
REMETTRE PERMETTRE PROMETTRE SOUMETTRE ADMETTRE COMMETTRE TRANSMETTRE DÉMETTRE OMETTRE
CONDUIRE PRODUIRE RÉDUIRE TRADUIRE SÉDUIRE DÉDUIRE INDUIRE
REFAIRE DÉFAIRE SATISFAIRE CONTREFAIRE
REVOIR PRÉVOIR ENTREVOIR POURVOIR
REPRENDRE COMPRENDRE ENTREPRENDRE APPRENDRE SURPRENDRE DÉPRENDRE MÉPRENDRE
RETIRER ATTIRER SOUTIRER
RECHARGER DÉCHARGER SURCHARGER
RECOUVRIR DÉCOUVRIR
PARCOURIR SECOURIR ACCOURIR RECOURIR
ENTENDRE ATTENDRE PRÉTENDRE RETENDRE DÉTENDRE
REPOSER DÉPOSER IMPOSER EXPOSER SUPPOSER COMPOSER PROPOSER OPPOSER DISPOSER TRANSPOSER APPOSER PRÉPOSER
IMPRIMER EXPRIMER COMPRIMER DÉPRIMER SUPPRIMER RÉPRIMER OPPRIMER
PRÉCÉDER SUCCÉDER EXCÉDER CONCÉDER ACCÉDER
ABSTRAIRE EXTRAIRE DISTRAIRE SOUSTRAIRE
RELEVER ENLEVER SOULEVER PRÉLEVER
REMONTER DÉMONTER SURMONTER
REPASSER DÉPASSER SURPASSER
REDIRE MÉDIRE PRÉDIRE CONTREDIRE INTERDIRE MAUDIRE
RELIRE REFERMER ENFERMER RENFERMER
REDONNER PARDONNER ORDONNER ABANDONNER
REGARDER SAUVEGARDER
CHÂTEAU BATEAU GÂTEAU COUTEAU CHAPEAU CHAMEAU TROUPEAU AGNEAU RIDEAU TABLEAU MANTEAU MARTEAU ANNEAU DRAPEAU ROSEAU RUISSEAU VAISSEAU HAMEAU PLATEAU TOMBEAU BUREAU
PORTEMANTEAU PORTEFEUILLE PORTEMONNAIE PORTEPAROLE TIREBOUCHON TIRELIRE GRATTECIEL TOURNESOL TOURNEVIS PASSEPORT PASSEPARTOUT
BONJOUR BONSOIR BONHEUR BONHOMME MALHEUR MALCHANCE BEAUCOUP BEAUTÉ SOUSMARIN SOUSSOL SURNOM SURPRISE SURFACE ENTREPRISE ENTRACTE
ACTION NATION FONCTION PORTION QUESTION SECTION POTION LOTION MOTION ÉMOTION ÉDITION POSITION CONDITION RÉACTION ATTENTION
MOMENT MOUVEMENT VÊTEMENT ÉLÉMENT SENTIMENT LENTEMENT DOUCEMENT VRAIMENT SOUVENT PARFAIT DÉFAIT FORFAIT BIENFAIT MÉFAIT
VOYAGE VILLAGE NUAGE PAYSAGE MESSAGE BAGAGE BRICOLAGE FROMAGE COURAGE AVANTAGE MARIAGE ORAGE
MAISON MANGER MARCHE MARIN MASQUE MATIN MAGIE MALADE MAMAN MAIRIE MAIGRE
PAPIER PARTIR PARTIE PAROLE PARC PALAIS PANIER PAQUET PAYSAN
BANANE BANQUE BARQUE BAGUE BALAI BALLON BARRAGE
TASSE TALENT TAILLE TARTE TAPIS TABLE
LAPIN LAMPE LANGUE LAINE LARME LAVABO
POISSON POMME POUDRE POIRE POÈME POULE POTAGE POUSSIÈRE
ROUTE ROUGE ROBE ROMAN ROSE ROUE ROCHER
CHANTER CHANSON CHARGE CHANCE CHAMBRE CHALEUR CHARIOT CHAPITRE CHAUSSURE CHATAIGNE
COULEUR COUTEAU COURAGE COURIR COUPER CORDE CORPS COTON
DOULEUR DOUCEUR DOUCHE DROITE DRAGON DESSIN DESSERT
FAMILLE FENÊTRE FORÊT FOURMI FRAISE FROMAGE FUMÉE
GARÇON GARDIEN GÉANT GRENIER GUITARE GRANDPÈRE GRANDMÈRE
HISTOIRE HIVER HORLOGE HÔPITAL HUMEUR
JARDIN JAMBON JOURNAL JUMELLE JUPE
LUMIÈRE LUNETTE LUTTER LAPINOU
MIROIR MOUCHE MOUTON MUSIQUE MUSÉE MONTAGNE MONSIEUR
NUAGE NOISETTE NOUVEAU NUMÉRO
OISEAU ORANGE ORDRE OREILLE OUTIL
PAPILLON PARAPLUIE PEINTURE PINCEAU PLUME PRINCESSE PRINTEMPS PIRATE PLAGE
RIVIÈRE RENARD RÊVEUR ROBOT
SOLEIL SOURIS SOURCIL SORCIÈRE SAUCISSE SERPENT SILENCE SUCRERIE
TRAVAIL TRÉSOR TROTTOIR TORTUE TONNERRE TOMATE TRACTEUR
VOITURE VACANCES VALISE VENDREDI VERRE VIOLON VOLEUR
`;

  root.PYRAMIDE_DATA = { THEMES, PAIRS, WORDS };
  if (typeof module !== 'undefined') module.exports = root.PYRAMIDE_DATA;
})(typeof window !== 'undefined' ? window : globalThis);
