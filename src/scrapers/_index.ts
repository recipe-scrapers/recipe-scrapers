import { AbstractScraper } from '@/abstract-scraper'
import type { NoUnknownKeys } from '@/types/recipe-result.interface'
import type { RecipeFields } from '@/types/recipe.interface'
import type { ScraperOptions } from '@/types/scraper.interface'

import { AberleHome } from './aberlehome'
import { AbuelasCounter } from './abuelascounter'
import { ACoupleCooks } from './acouplecooks'
import { AfghanKitchenRecipes } from './afghankitchenrecipes'
import { AHealthySliceOfLife } from './ahealthysliceoflife'
import { AldiAustralia } from './aldiaustralia'
import { AldiNord } from './aldinord'
import { AldiSued } from './aldisued'
import { AldiSuisse } from './aldisuisse'
import { ALittleBitYummy } from './alittlebityummy'
import { AlltOmMat } from './alltommat'
import { AmazingOriental } from './amazingoriental'
import { AmericasTestKitchen } from './americastestkitchen'
import { Argiro } from './argiro'
import { Arla } from './arla'
import { AtelierDesChefs } from './atelierdeschefs'
import { Bakels } from './bakels'
import { BarefootContessa } from './barefootcontessa'
import { BBCFood } from './bbcfood'
import { BBCGoodFood } from './bbcgoodfood'
import { BettyCrocker } from './bettycrocker'
import { BeyondFrosting } from './beyondfrosting'
import { BigOven } from './bigoven'
import { BlueJeanChef } from './bluejeanchef'
import { Bodybuilding } from './bodybuilding'
import { Bofrost } from './bofrost'
import { BongEats } from './bongeats'
import { BrianLagerstrom } from './brianlagerstrom'
import { BriceletBaklava } from './briceletbaklava'
import { CDKitchen } from './cdkitchen'
import { ChefNini } from './chefnini'
import { CookEatShare } from './cookeatshare'
import { CookiesAndCups } from './cookiesandcups'
import { CookingCircle } from './cookingcircle'
import { CookingLight } from './cookinglight'
import { Cookomix } from './cookomix'
import { Cookpad } from './cookpad'
import { CooksCountry } from './cookscountry'
import { CooksIllustrated } from './cooksillustrated'
import { CookTalk } from './cooktalk'
import { CookWell } from './cookwell'
import { Costco } from './costco'
import { Culy } from './culy'
import { DagelijkseKost } from './dagelijksekost'
import { DamnDelicious } from './damndelicious'
import { Delish } from './delish'
import { DishNZ } from './dishnz'
import { DobruChut } from './dobruchut'
import { DomesticateMe } from './domesticateme'
import { DonalSkehan } from './donalskehan'
import { DR } from './dr'
import { EatSmarter } from './eatsmarter'
import { Eatwell101 } from './eatwell101'
import { EditionsLarousse } from './editionslarousse'
import { EggsCa } from './eggsca'
import { Epicurious } from './epicurious'
import { EthanChlebowski } from './ethanchlebowski'
import { FarmhouseDelivery } from './farmhousedelivery'
import { FattoInCasaDaBenedetta } from './fattoincasadabenedetta'
import { FelixKitchen } from './felixkitchen'
import { Festligare } from './festligare'
import { FineDiningLovers } from './finedininglovers'
import { FitMenCook } from './fitmencook'
import { FoodAndWine } from './foodandwine'
import { FoodFidelity } from './foodfidelity'
import { FoodNetworkUK } from './foodnetworkuk'
import { FoodRepublic } from './foodrepublic'
import { ForksOverKnives } from './forksoverknives'
import { FranzoesischKochen } from './franzoesischkochen'
import { G750g } from './g750g'
import { GesundAktiv } from './gesundaktiv'
import { GoodHousekeeping } from './goodhousekeeping'
import { GourmetTraveller } from './gourmettraveller'
import { GrandFrais } from './grandfrais'
import { GreatBritishChefs } from './greatbritishchefs'
import { GrimGrains } from './grimgrains'
import { GroupRecipes } from './grouprecipes'
import { HassanChef } from './hassanchef'
import { HeadbangersKitchen } from './headbangerskitchen'
import { HELLOFRESH_COUNTRY_HOSTS, HelloFresh } from './hellofresh'
import { HersheyLand } from './hersheyland'
import { HilahCooking } from './hilahcooking'
import { HomeChef } from './homechef'
import { InGoodFlavor } from './ingoodflavor'
import { InspiredTaste } from './inspiredtaste'
import { IrishCentral } from './irishcentral'
import { JamieOliver } from './jamieoliver'
import { JoshuaWeissman } from './joshuaweissman'
import { JulieGoodwin } from './juliegoodwin'
import { JustBento } from './justbento'
import { JustOneCookbook } from './justonecookbook'
import { KellysCleanKitchen } from './kellyscleankitchen'
import { KeukenLiefde } from './keukenliefde'
import { KiddoKitchen } from './kiddokitchen'
import { Kikkoman } from './kikkoman'
import { KingArthur } from './kingarthur'
import { KitchenAidAustralia } from './kitchenaidaustralia'
import { Kochbucher } from './kochbucher'
import { KookJij } from './kookjij'
import { KrollsKorner } from './krollskorner'
import { KuchniaDomowa } from './kuchniadomowa'
import { KuchynaLidla } from './kuchynalidla'
import { KwestiaSmaku } from './kwestiasmaku'
import { LAtelierDeRoxane } from './latelierderoxane'
import { LeanAndGreenRecipes } from './leanandgreenrecipes'
import { LekkerEnSimpel } from './lekkerensimpel'
import { LoveAndLemons } from './loveandlemons'
import { Maangchi } from './maangchi'
import { MatPrat } from './matprat'
import { McCormick } from './mccormick'
import { MelJoulwan } from './meljoulwan'
import { Mindmegette } from './mindmegette'
import { Mob } from './mob'
import { MundoDeReceitasBimby } from './mundodereceitasbimby'
import { MyKitchen101 } from './mykitchen101'
import { MyPlate } from './myplate'
import { NDR } from './ndr'
import { NetaCooks } from './netacooks'
import { NHS } from './nhs'
import { NibbleDish } from './nibbledish'
import { NIHHealthyEating } from './nihhealthyeating'
import { NordicWare } from './nordicware'
import { NRK } from './nrk'
import { NutritionByNathalie } from './nutritionbynathalie'
import { NYTimes } from './nytimes'
import { OkokoRecepten } from './okokorecepten'
import { OnceUponAChef } from './onceuponachef'
import { OttolenghiBooks } from './ottolenghibooks'
import { OwenHan } from './owenhan'
import { Panelinha } from './panelinha'
import { PaniniHappy } from './paninihappy'
import { PickUpLimes } from './pickuplimes'
import { Picnic } from './picnic'
import { PlatingPixels } from './platingpixels'
import { PoppyCooks } from './poppycooks'
import { PopSugar } from './popsugar'
import { PotatoRolls } from './potatorolls'
import { PrimalEdgeHealth } from './primaledgehealth'
import { Przepisy } from './przepisy'
import { PurpleCarrot } from './purplecarrot'
import { QuakerOats } from './quakeroats'
import { Quitoque } from './quitoque'
import { RealFoodTesco } from './realfoodtesco'
import { ReceitasIG } from './receitasig'
import { ReceitasNestle } from './receitasnestle'
import { ReceptyPreVas } from './receptyprevas'
import { RecettePlus } from './recetteplus'
import { RecipeLand } from './recipeland'
import { Reishunger } from './reishunger'
import { Rezeptwelt } from './rezeptwelt'
import { Ricetta } from './ricetta'
import { RicettePerBimby } from './ricetteperbimby'
import { RosannaPansino } from './rosannapansino'
import { RutgerBakt } from './rutgerbakt'
import { SaboresAjinomoto } from './saboresajinomoto'
import { SallysBlog } from './sallysblog'
import { SamsungFood } from './samsungfood'
import { SchoolOfWok } from './schoolofwok'
import { SimplyCookit } from './simplycookit'
import { SimplyRecipes } from './simplyrecipes'
import { Sizzlefish } from './sizzlefish'
import { Smulweb } from './smulweb'
import { SouthernLiving } from './southernliving'
import { SpisBedre } from './spisbedre'
import { StaySnatched } from './staysnatched'
import { StreetKitchenHu } from './streetkitchenhu'
import { Sunset } from './sunset'
import { TasteAtlas } from './tasteatlas'
import { TasteAU } from './tasteau'
import { TasteOfHome } from './tasteofhome'
import { TastingHistory } from './tastinghistory'
import { TastyKitchen } from './tastykitchen'
import { TenThousandRecipe } from './tenthousandrecipe'
import { TheCleverCarrot } from './theclevercarrot'
import { TheCookingGuy } from './thecookingguy'
import { TheGlutenFreeAustrian } from './theglutenfreeaustrian'
import { TheHappyFoodie } from './thehappyfoodie'
import { TheKitchenMagpie } from './thekitchenmagpie'
import { TheKitchn } from './thekitchn'
import { TheModernProper } from './themodernproper'
import { TheOldWomanAndTheSea } from './theoldwomanandthesea'
import { ThePioneerWoman } from './thepioneerwoman'
import { ThePlantBasedSchool } from './theplantbasedschool'
import { TheSpruceEats } from './thespruceeats'
import { TimesOfIndia } from './timesofindia'
import { Tine } from './tine'
import { Tofoo } from './tofoo'
import { TudoGostoso } from './tudogostoso'
import { TwentyFourKitchen } from './twentyfourkitchen'
import { UitPaulinesKeuken } from './uitpaulineskeuken'
import { USAPears } from './usapears'
import { Valdemarsro } from './valdemarsro'
import { VarechaPravda } from './varechapravda'
import { VeroniqueCloutier } from './veroniquecloutier'
import { Waitrose } from './waitrose'
import { WDR } from './wdr'
import { WeightWatchers } from './weightwatchers'
import { WholeFoodsMarket } from './wholefoodsmarket'
import { Wikibooks } from './wikibooks'
import { WilliamsSonoma } from './williamssonoma'
import { WomensWeeklyFood } from './womensweeklyfood'
import { Woop } from './woop'
import { Xiachufang } from './xiachufang'
import { Zaubertopf } from './zaubertopf'
import { Zeit } from './zeit'

/**
 * Constructor type for scraper classes. Instances type `parse()` and
 * `safeParse()` by the options they are constructed with.
 */
export type ScraperClass = {
  new <Options extends ScraperOptions>(
    html: string,
    url: string,
    options: Options & NoUnknownKeys<Options, ScraperOptions>,
  ): AbstractScraper<Options>
  new (html: string, url: string, options?: ScraperOptions): AbstractScraper
  host(): string
  schemaOrgOnly?: boolean
}

/**
 * Scrapers with custom extraction logic.
 * Adding a new scraper only requires adding it to this list.
 */
const customScraperClasses = [
  AberleHome,
  AbuelasCounter,
  ACoupleCooks,
  AfghanKitchenRecipes,
  AHealthySliceOfLife,
  AldiAustralia,
  AldiNord,
  AldiSued,
  AldiSuisse,
  ALittleBitYummy,
  AlltOmMat,
  AmazingOriental,
  AmericasTestKitchen,
  Argiro,
  Arla,
  AtelierDesChefs,
  Bakels,
  BarefootContessa,
  BBCFood,
  BBCGoodFood,
  BettyCrocker,
  BeyondFrosting,
  BigOven,
  BlueJeanChef,
  Bodybuilding,
  Bofrost,
  BongEats,
  BrianLagerstrom,
  BriceletBaklava,
  CDKitchen,
  ChefNini,
  CookEatShare,
  CookiesAndCups,
  CookingCircle,
  CookingLight,
  Cookomix,
  Cookpad,
  CooksCountry,
  CooksIllustrated,
  CookTalk,
  CookWell,
  Costco,
  Culy,
  DagelijkseKost,
  DamnDelicious,
  Delish,
  DishNZ,
  DobruChut,
  DomesticateMe,
  DonalSkehan,
  DR,
  EatSmarter,
  Eatwell101,
  EditionsLarousse,
  EggsCa,
  Epicurious,
  EthanChlebowski,
  FarmhouseDelivery,
  FattoInCasaDaBenedetta,
  FelixKitchen,
  Festligare,
  FineDiningLovers,
  FitMenCook,
  FoodAndWine,
  FoodFidelity,
  FoodNetworkUK,
  FoodRepublic,
  ForksOverKnives,
  FranzoesischKochen,
  G750g,
  GesundAktiv,
  GoodHousekeeping,
  GourmetTraveller,
  GrandFrais,
  GreatBritishChefs,
  GrimGrains,
  GroupRecipes,
  HassanChef,
  HeadbangersKitchen,
  HelloFresh,
  HersheyLand,
  HilahCooking,
  HomeChef,
  InGoodFlavor,
  InspiredTaste,
  IrishCentral,
  JamieOliver,
  JoshuaWeissman,
  JulieGoodwin,
  JustBento,
  JustOneCookbook,
  KellysCleanKitchen,
  KeukenLiefde,
  KiddoKitchen,
  Kikkoman,
  KingArthur,
  KitchenAidAustralia,
  Kochbucher,
  KookJij,
  KrollsKorner,
  KuchniaDomowa,
  KuchynaLidla,
  KwestiaSmaku,
  LAtelierDeRoxane,
  LeanAndGreenRecipes,
  LekkerEnSimpel,
  LoveAndLemons,
  Maangchi,
  MatPrat,
  McCormick,
  MelJoulwan,
  Mindmegette,
  Mob,
  MundoDeReceitasBimby,
  MyKitchen101,
  MyPlate,
  NDR,
  NetaCooks,
  NHS,
  NibbleDish,
  NIHHealthyEating,
  NordicWare,
  NRK,
  NutritionByNathalie,
  NYTimes,
  OkokoRecepten,
  OnceUponAChef,
  OttolenghiBooks,
  OwenHan,
  Panelinha,
  PaniniHappy,
  PickUpLimes,
  Picnic,
  PlatingPixels,
  PoppyCooks,
  PopSugar,
  PotatoRolls,
  PrimalEdgeHealth,
  Przepisy,
  PurpleCarrot,
  QuakerOats,
  Quitoque,
  RealFoodTesco,
  ReceitasIG,
  ReceitasNestle,
  ReceptyPreVas,
  RecettePlus,
  RecipeLand,
  Reishunger,
  Rezeptwelt,
  Ricetta,
  RicettePerBimby,
  RosannaPansino,
  RutgerBakt,
  SaboresAjinomoto,
  SallysBlog,
  SamsungFood,
  SchoolOfWok,
  SimplyCookit,
  SimplyRecipes,
  Sizzlefish,
  Smulweb,
  SouthernLiving,
  SpisBedre,
  StaySnatched,
  StreetKitchenHu,
  Sunset,
  TasteAtlas,
  TasteAU,
  TasteOfHome,
  TastingHistory,
  TastyKitchen,
  TenThousandRecipe,
  TheCleverCarrot,
  TheCookingGuy,
  TheGlutenFreeAustrian,
  TheHappyFoodie,
  TheKitchenMagpie,
  TheKitchn,
  TheModernProper,
  TheOldWomanAndTheSea,
  ThePioneerWoman,
  TheSpruceEats,
  ThePlantBasedSchool,
  TimesOfIndia,
  Tine,
  Tofoo,
  TudoGostoso,
  TwentyFourKitchen,
  UitPaulinesKeuken,
  USAPears,
  Valdemarsro,
  VarechaPravda,
  VeroniqueCloutier,
  Waitrose,
  WDR,
  WeightWatchers,
  WholeFoodsMarket,
  Wikibooks,
  WilliamsSonoma,
  WomensWeeklyFood,
  Woop,
  Xiachufang,
  Zaubertopf,
  Zeit,
] as const satisfies readonly ScraperClass[]

/**
 * Hosts that can rely on generic schema.org extraction
 * and do not need dedicated scraper classes.
 */
const SCHEMA_ORG_ONLY_HOSTS = [
  '15gram.be',
  '40aprons.com',
  'addapinch.com',
  'adozensundays.com',
  'afarmgirlsdabbles.com',
  'aflavorjournal.com',
  'ah.nl',
  'akispetretzikis.com',
  'allthehealthythings.com',
  'altonbrown.com',
  'allrecipes.com',
  'ameessavorydish.com',
  'archanaskitchen.com',
  'barefootinthepines.com',
  'bestrecipes.com.au',
  'bettybossi.ch',
  'blueapron.com',
  'bonappetit.com',
  'bowlofdelicious.com',
  'brasspine.com',
  'budgetbytes.com',
  'comidinhasdochef.com',
  'corriecooks.com',
  'cuisineaz.com',
  'eatingwell.com',
  'chefjeanpierre.com',
  'chewoutloud.com',
  'eatthismuch.com',
  'erinliveswhole.com',
  'familyfoodonthetable.com',
  'farmhouseonboone.com',
  'food.com',
  'goodfooddiscoveries.com',
  'halfbakedharvest.com',
  'hofer.at',
  'howtofeedaloon.com',
  'inbloombakery.com',
  'indianhealthyrecipes.com',
  'innit.com',
  'insanelygoodrecipes.com',
  'joyfoodsunshine.com',
  'joythebaker.com',
  'kitchendreaming.com',
  'kitchensanctuary.com',
  'lacucinaitaliana.it',
  'lecker.de',
  'lecremedelacrumb.com',
  'lifestyleofafoodie.com',
  'livelytable.com',
  'marmiton.org',
  'marthastewart.com',
  'misya.info',
  'moulinex.fr',
  'mykoreankitchen.com',
  'natashaskitchen.com',
  'naturallyella.com',
  'noracooks.com',
  'norecipes.com',
  'nosalty.hu',
  'number-2-pencil.com',
  'organicallyaddison.com',
  'projectgezond.nl',
  'rachlmansfield.com',
  'recipetineats.com',
  'rewe.de',
  'savorynothings.com',
  'seriouseats.com',
  'shelikesfood.com',
  'simplegreensmoothies.com',
  'skinnytaste.com',
  'southerncastiron.com',
  'sunbasket.com',
  'sundpaabudget.dk',
  'sweetcsdesigns.com',
  'tastesbetterfromscratch.com',
  'tasty.co',
  'tastyoven.com',
  'thebigmansworld.com',
  'thecookierookie.com',
  'theincrediblebulks.com',
  'themediterraneandish.com',
  'therecipecritic.com',
  'thevintagemixer.com',
  'tidymom.net',
  'unsophisticook.com',
  'vegolosi.it',
  'watchwhatueat.com',
  'wellplated.com',
  'whole30.com',
  'zestfulkitchen.com',
  '101cookbooks.com',
  '365daysofbakingandmore.com',
  'abeautifulmess.com',
  'acozykitchen.com',
  'afullliving.com',
  'alexandracooks.com',
  'amazingribs.com',
  'amberskitchencooks.com',
  'ambitiouskitchen.com',
  'anitalianinmykitchen.com',
  'asweetpeachef.com',
  'aubreyskitchen.com',
  'averiecooks.com',
  'bakerbynature.com',
  'bakewithzoha.com',
  'baking-sense.com',
  'bakingmischief.com',
  'barefeetinthekitchen.com',
  'belleofthekitchen.com',
  'bellyfull.net',
  'betterfoodguru.com',
  'biancazapatka.com',
  'biggerbolderbaking.com',
  'billyparisi.com',
  'blessthismessplease.com',
  'blogghetti.com',
  'breadtopia.com',
  'brokenovenbaking.com',
  'cafedelites.com',
  'cakemehometonight.com',
  'cakewhiz.com',
  'cambreabakes.com',
  'carlsbadcravings.com',
  'castironketo.net',
  'castironskilletcooking.com',
  'celebratingsweets.com',
  'chefkoch.de',
  'chefsavvy.com',
  'ciaoflorentina.com',
  'closetcooking.com',
  'cloudykitchen.com',
  'coleycooks.com',
  'colleenchristensennutrition.com',
  'cookedandloved.com',
  'cookieandkate.com',
  'cookingclassy.com',
  'cookinglsl.com',
  'cookingwithjanica.com',
  'cookwithdana.com',
  'copykat.com',
  'countryliving.com',
  'crazyforcrust.com',
  'creativecanning.com',
  'cucchiaio.it',
  'cybercook.com.br',
  'daringgourmet.com',
  'dashfordinner.com',
  'deliciouslyella.com',
  'deliciouslysprinkled.com',
  'delscookingtwist.com',
  'dinneratthezoo.com',
  'dinnerthendessert.com',
  'downshiftology.com',
  'eatingbirdfood.com',
  'eatingeuropean.com',
  'eatingonadime.com',
  'eattolerant.de',
  'eatwhattonight.com',
  'elavegan.com',
  'emilybites.com',
  'emmikochteinfach.de',
  'errenskitchen.com',
  'everyday-delicious.com',
  'everydaypie.com',
  'evolvingtable.com',
  'familyspice.com',
  'fantabulosity.com',
  'feastingathome.com',
  'feelgoodfoodie.net',
  'fifteenspatulas.com',
  'figjar.com',
  'fithealthymacros.com',
  'fitslowcookerqueen.com',
  'food52.com',
  'foodbymaria.com',
  'forktospoon.com',
  'garlicandzest.com',
  'garnishandglaze.com',
  'gimmesomeoven.com',
  'girlgonegourmet.com',
  'girlversusdough.com',
  'glutenfreeonashoestring.com',
  'godt.no',
  'gonnawantseconds.com',
  'goodstuff.recipes',
  'gousto.co.uk',
  'grandbaby-cakes.com',
  'handletheheat.com',
  'healthywithachanceofsprinkles.com',
  'heatherchristo.com',
  'heb.com',
  'homeandplate.com',
  'hostthetoast.com',
  'houseofnasheats.com',
  'houseofyumm.com',
  'howtocook.recipes',
  'hungryhappens.net',
  'iamafoodblog.com',
  'iambaker.net',
  'ica.se',
  'im-worthy.com',
  'inspiralized.com',
  'iowagirleats.com',
  'izzycooking.com',
  'jimcooksfoodgood.com',
  'jocooks.com',
  'jow.fr',
  'joyfullymad.com',
  'juliasalbum.com',
  'jumbo.com',
  'justalittlebitofbacon.com',
  'justataste.com',
  'justinesnacks.com',
  'kennethtemple.com',
  'kitchendivas.com',
  'kitchenstories.com',
  'kochbar.de',
  'koket.se',
  'kristineskitchenblog.com',
  'lanascooking.com',
  'laurenslatest.com',
  'leitesculinaria.com',
  'letscampsmore.com',
  'leukerecepten.nl',
  'littleferrarokitchen.com',
  'littlespicejar.com',
  'littlespoonfarm.com',
  'littlesunnykitchen.com',
  'lmld.org',
  'lolascocina.com',
  'lovingitvegan.com',
  'madensverden.dk',
  'madsvin.com',
  'makeitdairyfree.com',
  'mealprepmanual.com',
  'meganvskitchen.com',
  'melissaknorris.com',
  'melskitchencafe.com',
  'mexicanplease.com',
  'miljuschka.nl',
  'minimalistbaker.com',
  'ministryofcurry.com',
  'mobkitchen.co.uk',
  'modernhoney.com',
  'momontimeout.com',
  'momswithcrockpots.com',
  'mybakingaddiction.com',
  'myjewishlearning.com',
  'mykidslickthebowl.com',
  'mykitchen101en.com',
  'myrecipes.com',
  'myriadrecipes.com',
  'myvegetarianroots.com',
  'newdadskitchen.com',
  'notenoughcinnamon.com',
  'nourishedbynutrition.com',
  'nutritionfacts.org',
  'ohsheglows.com',
  'omnivorescookbook.com',
  'onesweetappetite.com',
  'ourbestbites.com',
  'paleorunningmomma.com',
  'panlasangpinoy.com',
  'peelwithzeal.com',
  'persnicketyplates.com',
  'piesandplots.net',
  'pilipinasrecipes.com',
  'pinchofyum.com',
  'pinkowlkitchen.com',
  'plantyou.com',
  'platingsandpairings.com',
  'plowingthroughlife.com',
  'practicalselfreliance.com',
  'preppykitchen.com',
  'pressureluckcooking.com',
  'purelypope.com',
  'rainbowplantlife.com',
  'realfoodwell.com',
  'realsimple.com',
  'receitas.globo.com',
  'recept.se',
  'recipeforperfection.com',
  'recipegirl.com',
  'reciperunner.com',
  'redhousespice.com',
  'relish.com',
  'ricette.giallozafferano.it',
  'sallysbakingaddiction.com',
  'sandwichtribunal.com',
  'saveur.com',
  'savoringthegood.com',
  'savorythoughts.com',
  'scrummylane.com',
  'simple-veganista.com',
  'simplyquinoa.com',
  'simplyscratch.com',
  'simplywhisked.com',
  'sipandfeast.com',
  'smalltownwoman.com',
  'sobors.hu',
  'somuchfoodblog.com',
  'southernbite.com',
  'spainonafork.com',
  'spendwithpennies.com',
  'spicysouthernkitchen.com',
  'springlane.de',
  'stacyling.com',
  'steamykitchen.com',
  'sudachirecipes.com',
  'sugarhero.com',
  'sugarmaplefarmhouse.com',
  'sugarspunrun.com',
  'sweetpeasandsaffron.com',
  'swissmilk.ch',
  'tableanddish.com',
  'tasteandtellblog.com',
  'tastefullygrace.com',
  'tastesoflizzyt.com',
  'tatyanaseverydayfood.com',
  'teakandthyme.com',
  'thealmondeater.com',
  'thecountrycook.net',
  'thefirstmess.com',
  'thefoodcharlatan.com',
  'thefoodietakesflight.com',
  'theguardian.com',
  'thekitchencommunity.org',
  'theloopywhisk.com',
  'themagicalslowcooker.com',
  'thepalatablelife.com',
  'thesaltymarshmallow.com',
  'thespicetrain.com',
  'thesuburbansoapbox.com',
  'thewoksoflife.com',
  'thewoodenskillet.com',
  'thinlicious.com',
  'thishealthytable.com',
  'toriavey.com',
  'twopeasandtheirpod.com',
  'valentinascorner.com',
  'vanillaandbean.com',
  'veganricha.com',
  'vegrecipesofindia.com',
  'wearenotmartha.com',
  'wedishitup.com',
  'whatsgabycooking.com',
  'wyseguide.com',
  'yemek.com',
  'bitsofcarey.com',
  'claudia.abril.com.br',
  'davidlebovitz.com',
  'drizzleanddip.com',
  'eatliverun.com',
  'kalejunkie.com',
  'kennymcgovern.com',
  'lacucinaitaliana.com',
  'leckerschmecker.me',
  'madamecuisine.de',
  'motherthyme.com',
  'pingodoce.pt',
  'saltpepperskillet.com',
  'strongrfastr.com',
  'vegetarbloggen.no',
  'zenbelly.com',
] as const satisfies readonly string[]

/**
 * Site names for Schema.org-only Hosts whose pages publish none, taken from
 * their page titles. A site name describes the Host, so it may be stated.
 */
const SCHEMA_ORG_ONLY_SITE_NAMES: Readonly<Record<string, string>> = {
  'cybercook.com.br': 'CyberCook',
  'eatliverun.com': 'Eat, Live, Run',
  'eatthismuch.com': 'Eat This Much',
  'innit.com': 'Innit',
  'motherthyme.com': 'Mother Thyme',
  'moulinex.fr': 'Moulinex',
  'strongrfastr.com': 'Strongr Fastr',
  'sunbasket.com': 'Sunbasket',
  'thevintagemixer.com': 'Vintage Mixer',
  'vegetarbloggen.no': 'Vegetarbloggen',
}

function createSchemaOrgOnlyScraper(host: string): ScraperClass {
  const siteName = SCHEMA_ORG_ONLY_SITE_NAMES[host]

  return class extends AbstractScraper {
    static readonly schemaOrgOnly = true

    static host() {
      return host
    }

    protected override readonly extractors = siteName
      ? {
          siteName: (prevValue: RecipeFields['siteName'] | undefined) => prevValue || siteName,
        }
      : {}
  }
}

const schemaOrgOnlyScraperClasses = SCHEMA_ORG_ONLY_HOSTS.map((host) =>
  createSchemaOrgOnlyScraper(host),
)

/**
 * Optional host aliases.
 * Example: 'bbc.co.uk': BBCFood
 */
const scraperAliases: Readonly<Record<string, ScraperClass>> = {
  'bakels.com.au': Bakels,
  'bbc.co.uk': BBCFood,
  'britishbakels.co.uk': Bakels,
  'm.10000recipe.com': TenThousandRecipe,
  'wholefoodsmarket.co.uk': WholeFoodsMarket,
  ...Object.fromEntries(HELLOFRESH_COUNTRY_HOSTS.map((host) => [host, HelloFresh])),
}

function buildScraperRegistry(
  classes: readonly ScraperClass[],
  aliases: Readonly<Record<string, ScraperClass>>,
): Record<string, ScraperClass> {
  const registry: Record<string, ScraperClass> = {}

  const registerHost = (host: string, scraper: ScraperClass, source: string) => {
    const existing = registry[host]

    if (existing && existing !== scraper) {
      throw new Error(`Duplicate scraper key '${host}' from ${source}.`)
    }

    registry[host] = scraper
  }

  for (const scraper of classes) {
    registerHost(scraper.host(), scraper, 'host()')
  }

  for (const [alias, scraper] of Object.entries(aliases)) {
    registerHost(alias, scraper, 'alias')
  }

  return registry
}

/**
 * A map of all scrapers keyed by host and aliases.
 */
export const scrapers = buildScraperRegistry(
  [...customScraperClasses, ...schemaOrgOnlyScraperClasses],
  scraperAliases,
)
