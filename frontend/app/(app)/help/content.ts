// Guide text in English and Roman Urdu. Button and page names stay in English so they
// match what is on screen.
export type GuideLang = "en" | "ur";

export type PageKey = "home" | "bill" | "items" | "suppliers" | "customers" | "bills" | "reports" | "staff" | "settings";

export interface Guide {
  ui: {
    badge: string;
    title: string;
    intro: string;
    makeBill: string;
    seeItems: string;
    wordList: string;
    firstDay: string;
    firstDayText: string;
    everyDay: string;
    everyDayText: string;
    pages: string;
    pagesText: string;
    ownerOnly: string;
    open: (name: string) => string;
    wordsText: string;
    findWord: string;
    noWord: (q: string) => string;
    questions: string;
    keys: string;
    backupAsk: string;
    language: string;
  };
  firstDay: { title: string; text: string; href: string }[];
  daily: { when: string; tasks: string[] }[];
  pages: Record<PageKey, { what: string; steps: string[] }>;
  words: { word: string; meaning: string }[];
  questions: { q: string; a: string }[];
  keys: { keys: string; does: string }[];
}

const en: Guide = {
  ui: {
    badge: "Guide",
    title: "How to use your shop app",
    intro: "Everything in one place: what each page is for, what to do every day, and the meaning of every word.",
    makeBill: "Make a bill",
    seeItems: "See items & stock",
    wordList: "Word list",
    firstDay: "Your first day",
    firstDayText: "Do these once, in this order.",
    everyDay: "Every day",
    everyDayText: "A simple routine that keeps stock and money right.",
    pages: "Each page, explained",
    pagesText: "The menu on the left, from top to bottom.",
    ownerOnly: "Owner only",
    open: (name) => `Open ${name} →`,
    wordsText: "What the words in the app mean.",
    findWord: "Find a word, e.g. udhaar or rack",
    noWord: (q) => `No word matches “${q}”.`,
    questions: "Common questions",
    keys: "Keyboard tips",
    backupAsk: "Did you back up today?",
    language: "Language of this guide",
  },
  firstDay: [
    { title: "Fill in your shop details", text: "Shop name, address and phone. They print on every bill.", href: "/settings" },
    { title: "Add your items", text: "One by one, or many at once from Excel. Put the rack number so staff can find things.", href: "/inventory" },
    { title: "Add your suppliers", text: "The people you buy from. Then you can see how much you owe each one.", href: "/purchasing" },
    { title: "Give each salesman a login", text: "A salesman can make bills but cannot change prices or see your profit.", href: "/team" },
    { title: "Make a test bill", text: "Sell one item to yourself and print the receipt to check it looks right.", href: "/pos" },
    { title: "Save a backup", text: "Download a backup and keep it on a USB stick or in Google Drive.", href: "/settings?tab=Backup" },
  ],
  daily: [
    { when: "Morning", tasks: ["Double-click the Shop POS icon on the desktop.", "Keep the black window open all day; it is the app running.", "Look at Home: anything running low? any udhaar to collect?"] },
    { when: "During the day", tasks: ["Make every sale in Make a Bill, so stock stays correct.", "Customer pays later? Press Udhaar on the bill.", "Goods arrived from a supplier? Receive them in Suppliers & Buying."] },
    { when: "Closing time", tasks: ["Check Items running low on Home and plan what to buy.", "Shop Settings → Backup → Download backup, copy it to your USB.", "Close the black window. Everything is saved."] },
  ],
  pages: {
    home: { what: "A quick look at today: money taken, number of bills, items running low and udhaar to collect.", steps: ["Open it every morning.", "Click an item under Items running low to see it.", "Click a customer under Udhaar to collect their money."] },
    bill: {
      what: "Where you sell. Each bill takes the items out of stock automatically.",
      steps: [
        "Type part of the item name (or its rack, like A3) and press Enter. Use ↑ ↓ to pick another match.",
        "Change the quantity with + and −, or type it (e.g. 12.5 feet of pipe).",
        "Choose how the customer pays: Cash, JazzCash, Easypaisa or Bank.",
        "Cash: leave Amount received empty if they paid the exact total, or type what they gave to see the change.",
        "Paying later: press Udhaar, type the customer's name and phone, and what they paid now (if anything).",
        "Press Save Bill, then Print.",
      ],
    },
    items: {
      what: "Every item you sell, its price, how many are left and which rack it is on.",
      steps: [
        "Add new item: name, group, unit (pieces, feet…), buying and selling price, quantity and rack.",
        "Warn me when only this many are left: set it, and the item shows on Home when it gets that low.",
        "Running low only: tick it to see what you need to buy.",
        "Print stock list: a sheet grouped by rack, with an empty column to count stock by hand.",
        "Add many from Excel: download the template, fill it in, then Preview and Import.",
        "Click an item's name to change its price or details.",
      ],
    },
    suppliers: {
      what: "What you need to buy, orders you send to suppliers, and how much money you owe each supplier.",
      steps: [
        "Need to buy: items that are running low, grouped by supplier, ready to turn into an order.",
        "Order from supplier: pick the supplier, add items and the price they charge.",
        "When the goods arrive, press Receive. Stock goes up and the supplier's bill is added to what you owe.",
        "Suppliers & money owed: press Pay supplier when you pay them, or Add bill for a purchase without an order.",
        "View account shows every bill and payment with the balance.",
      ],
    },
    customers: { what: "Your regular customers and how much udhaar each one owes you.", steps: ["The red amount is what the customer still owes.", "When they pay, click the tick next to the amount and type how much they paid.", "The WhatsApp button sends them a message with their balance."] },
    bills: { what: "Every bill ever made.", steps: ["Search by bill number, customer name or phone.", "Click a bill to print it again.", "Customer brings something back? Open the bill and take the items back. Stock goes up again."] },
    reports: { what: "How much you sold and how much profit you made, by day, item and group.", steps: ["Choose how many days to look at with the buttons at the top.", "Profit is selling price minus your buying price.", "Best-selling items show what to keep well stocked."] },
    staff: { what: "A separate login for each person who uses the app.", steps: ["Add a salesman with their own email and password.", "Tick only what they are allowed to do (returns, discounts…).", "Turn a login off when someone leaves."] },
    settings: { what: "Your shop details, receipt printing, passwords and backups.", steps: ["Shop details: name, address and phone on the bill.", "Receipt print: what the printed receipt shows.", "Backup (save data): download a backup, or bring one back after a problem."] },
  },
  words: [
    { word: "Bill", meaning: "The record of one sale. It is printed as a receipt for the customer." },
    { word: "Udhaar", meaning: "Money a customer owes you because they took goods now and will pay later." },
    { word: "Item", meaning: "Anything you sell, like a pipe, a tap or an elbow." },
    { word: "Stock", meaning: "How many of an item you have in the shop right now." },
    { word: "Running low", meaning: "An item has reached the number you set in “Warn me when only this many are left”." },
    { word: "Group (category)", meaning: "A family of items, like Pipes, Fittings or Taps. Helps you find and count things." },
    { word: "Unit", meaning: "How an item is counted: pieces (PCS), feet (FT), meters (MTR), sets, boxes…" },
    { word: "Rack", meaning: "The shelf or place where an item is kept, like A3. Shown when searching on a bill." },
    { word: "Barcode", meaning: "The striped code on a label. The app makes one if the item has none." },
    { word: "Buying price", meaning: "What you pay the supplier for one item. Only the owner can see it." },
    { word: "Selling price", meaning: "What the customer pays for one item." },
    { word: "Profit", meaning: "Selling price minus buying price, added up over your sales." },
    { word: "Supplier", meaning: "A company or person you buy goods from." },
    { word: "Order from supplier", meaning: "A list of items you ask a supplier to send. Printed or sent as a PDF." },
    { word: "Receive", meaning: "Telling the app the ordered goods arrived. Stock goes up by that amount." },
    { word: "Money owed (supplier)", meaning: "Bills from a supplier minus what you have paid them." },
    { word: "Return", meaning: "A customer brings items back. Stock goes up and you give money back or reduce their udhaar." },
    { word: "Backup", meaning: "A saved copy of all your shop data in one file. Keep it safe outside this PC." },
    { word: "Restore", meaning: "Putting a backup back, for example on a new PC. It replaces the current data." },
    { word: "Login", meaning: "An email and password that opens the app. Each person should have their own." },
  ],
  questions: [
    { q: "The app does not open in the browser.", a: "Double-click the Shop POS icon again and wait until the black window says Ready. Then open http://localhost:1994. If it says “already running”, just open that address." },
    { q: "It says “Too many login attempts”.", a: "Someone typed a wrong password too many times. Wait 15 minutes, or close the black window and start the app again." },
    { q: "I sold something but forgot to make a bill.", a: "Make the bill now with the same items, so the stock stays right." },
    { q: "A customer paid part of their udhaar.", a: "Open Customers & Udhaar, click the tick next to their amount and type what they paid." },
    { q: "Stock in the app is different from the shelf.", a: "Open Items & Stock, click the box icon on that item's row and set the real count. Print the stock list to count many items at once." },
    { q: "The PC broke. Is my data lost?", a: "Not if you kept backups. Install the app on the new PC, then Shop Settings → Backup → Restore and choose your latest backup file." },
    { q: "Does it need the internet?", a: "No. Everything stays on this PC. Only the first setup needs internet to download the app." },
  ],
  keys: [
    { keys: "Enter", does: "Adds the item you searched for to the bill" },
    { keys: "↑  ↓", does: "Choose another item from the search list" },
    { keys: "Esc", does: "Clears the search box or closes a window" },
    { keys: "Ctrl + K", does: "Search items or jump to any page" },
  ],
};

const ur: Guide = {
  ui: {
    badge: "Guide",
    title: "Apni dukaan ki app kaise chalayein",
    intro: "Sab kuch aik jagah: har page kis kaam ka hai, roz kya karna hai, aur har lafz ka matlab.",
    makeBill: "Bill banayein",
    seeItems: "Items aur stock dekhein",
    wordList: "Alfaaz ki list",
    firstDay: "Pehla din",
    firstDayText: "Yeh kaam aik dafa, isi tarteeb se karein.",
    everyDay: "Roz ka kaam",
    everyDayText: "Aik aasaan routine jis se stock aur paisa theek rehta hai.",
    pages: "Har page ki wazahat",
    pagesText: "Baayein taraf ka menu, oopar se neeche.",
    ownerOnly: "Sirf maalik",
    open: (name) => `${name} kholein →`,
    wordsText: "App mein aane wale alfaaz ka matlab.",
    findWord: "Lafz dhoondein, jaise udhaar ya rack",
    noWord: (q) => `“${q}” se koi lafz nahi mila.`,
    questions: "Aam sawaal",
    keys: "Keyboard ke tareeqay",
    backupAsk: "Kya aaj backup liya?",
    language: "Is guide ki zabaan",
  },
  firstDay: [
    { title: "Dukaan ki maloomat bharein", text: "Dukaan ka naam, pata aur phone. Yeh har bill par print hote hain.", href: "/settings" },
    { title: "Apne items daalein", text: "Aik aik kar ke, ya Excel se aik saath bohat saare. Rack number zaroor likhein taake staff cheez dhoond sake.", href: "/inventory" },
    { title: "Apne suppliers daalein", text: "Jin se aap maal khareedte hain. Phir aap dekh sakenge ke kis ka kitna dena hai.", href: "/purchasing" },
    { title: "Har salesman ka alag login banayein", text: "Salesman bill bana sakta hai, lekin qeemat nahi badal sakta aur aap ka munafa nahi dekh sakta.", href: "/team" },
    { title: "Aik test bill banayein", text: "Aik item khud ko bech kar receipt print karein aur dekhein ke theek hai.", href: "/pos" },
    { title: "Backup save karein", text: "Backup download kar ke USB ya Google Drive mein sambhaal lein.", href: "/settings?tab=Backup" },
  ],
  daily: [
    { when: "Subah", tasks: ["Desktop par Shop POS icon par double-click karein.", "Black window poora din khuli rakhein, yahi app chal rahi hai.", "Home dekhein: koi item kam to nahi? kisi ka udhaar lena hai?"] },
    { when: "Din bhar", tasks: ["Har sale Make a Bill mein karein, taake stock theek rahe.", "Customer baad mein dega? Bill par Udhaar dabayein.", "Supplier se maal aaya? Suppliers & Buying mein Receive karein."] },
    { when: "Dukaan band karte waqt", tasks: ["Home par Items running low dekhein aur khareedari ka sochein.", "Shop Settings → Backup → Download backup, phir usay USB mein copy karein.", "Black window band kar dein. Sab kuch save ho jata hai."] },
  ],
  pages: {
    home: { what: "Aaj ka hisaab aik nazar mein: aaj ki sale, kitne bill bane, kaun se items kam hain aur kitna udhaar lena hai.", steps: ["Roz subah yeh page kholein.", "Items running low mein kisi item par click kar ke usay dekhein.", "Udhaar wale customer par click kar ke us se paisa lein."] },
    bill: {
      what: "Yahan sale hoti hai. Har bill se items khud ba khud stock se kam ho jate hain.",
      steps: [
        "Item ke naam ka kuch hissa (ya rack, jaise A3) likhein aur Enter dabayein. Doosra item chunne ke liye ↑ ↓ dabayein.",
        "Tadaad + aur − se badlein, ya khud likhein (jaise 12.5 feet pipe).",
        "Customer kaise de raha hai chunein: Cash, JazzCash, Easypaisa ya Bank.",
        "Cash: agar poori raqam di hai to Amount received khaali chhor dein, ya jitna diya woh likhein taake baaqi paisa (change) nazar aaye.",
        "Baad mein dega: Udhaar dabayein, customer ka naam aur phone likhein, aur abhi jitna diya (agar diya) woh bhi.",
        "Save Bill dabayein, phir Print.",
      ],
    },
    items: {
      what: "Aap ka har item, us ki qeemat, kitne bache hain aur kis rack par rakha hai.",
      steps: [
        "Add new item: naam, group, unit (pieces, feet…), khareed aur bechne ki qeemat, tadaad aur rack.",
        "Warn me when only this many are left: yeh tadaad likhein, item itna kam hone par Home par nazar aayega.",
        "Running low only: tick lagayein to sirf woh items dikhenge jo khareedne hain.",
        "Print stock list: rack ke hisaab se list, ginti likhne ke liye khaali column ke saath.",
        "Add many from Excel: template download karein, bharein, phir Preview aur Import dabayein.",
        "Qeemat ya maloomat badalne ke liye item ke naam par click karein.",
      ],
    },
    suppliers: {
      what: "Kya khareedna hai, suppliers ko bheje gaye orders, aur har supplier ka kitna paisa dena hai.",
      steps: [
        "Need to buy: kam rehne wale items, supplier ke hisaab se, order banane ke liye tayyar.",
        "Order from supplier: supplier chunein, items aur un ki qeemat daalein.",
        "Maal aa jaye to Receive dabayein. Stock barh jata hai aur supplier ka bill aap ke dene mein jud jata hai.",
        "Suppliers & money owed: paisa dene par Pay supplier dabayein, ya baghair order ki khareedari ke liye Add bill.",
        "View account mein har bill aur payment balance ke saath nazar aati hai.",
      ],
    },
    customers: { what: "Aap ke customers aur har aik ka kitna udhaar baaqi hai.", steps: ["Laal raqam woh hai jo customer ne abhi deni hai.", "Jab paisa de, raqam ke saath wale tick par click kar ke jitna diya woh likhein.", "WhatsApp button se customer ko us ke baaqi ka message chala jata hai."] },
    bills: { what: "Ab tak bane saare bill.", steps: ["Bill number, customer ke naam ya phone se dhoondein.", "Bill par click kar ke dobara print karein.", "Customer cheez wapas laaya? Bill khol kar item wapas lein. Stock dobara barh jata hai."] },
    reports: { what: "Kitni sale hui aur kitna munafa hua, din, item aur group ke hisaab se.", steps: ["Oopar ke buttons se kitne din ka hisaab dekhna hai chunein.", "Munafa = bechne ki qeemat minus khareed ki qeemat.", "Sab se zyada bikne wale items batate hain ke kya zyada rakhna hai."] },
    staff: { what: "App chalane wale har shakhs ka alag login.", steps: ["Salesman ko us ki apni email aur password ke saath add karein.", "Sirf woh kaam tick karein jin ki ijazat hai (returns, discount…).", "Koi kaam chhor de to us ka login band kar dein."] },
    settings: { what: "Dukaan ki maloomat, receipt print, password aur backup.", steps: ["Shop details: bill par aane wala naam, pata aur phone.", "Receipt print: print hone wali receipt par kya aaye.", "Backup (save data): backup download karein, ya kisi masle ke baad purana backup wapas layein."] },
  },
  words: [
    { word: "Bill", meaning: "Aik sale ka record. Customer ko receipt ki shakal mein print hota hai." },
    { word: "Udhaar", meaning: "Woh paisa jo customer ne abhi maal le kar baad mein dena hai." },
    { word: "Item", meaning: "Har woh cheez jo aap bechte hain, jaise pipe, tooti ya elbow." },
    { word: "Stock", meaning: "Is waqt dukaan mein kisi item ki kitni tadaad maujood hai." },
    { word: "Running low", meaning: "Item us tadaad tak aa gaya jo aap ne “Warn me when only this many are left” mein likhi thi." },
    { word: "Group (category)", meaning: "Milte julte items ka gharana, jaise Pipes, Fittings ya Taps. Dhoondne aur ginne mein madad karta hai." },
    { word: "Unit", meaning: "Item kaise gina jata hai: pieces (PCS), feet (FT), meter (MTR), set, dabba…" },
    { word: "Rack", meaning: "Woh shelf ya jagah jahan item rakha hai, jaise A3. Bill par dhoondte waqt nazar aata hai." },
    { word: "Barcode", meaning: "Label par lakeeron wala code. Agar item par na ho to app khud bana deti hai." },
    { word: "Buying price", meaning: "Aik item ki woh qeemat jo aap supplier ko dete hain. Sirf maalik dekh sakta hai." },
    { word: "Selling price", meaning: "Aik item ki woh qeemat jo customer deta hai." },
    { word: "Profit", meaning: "Munafa: bechne ki qeemat minus khareed ki qeemat, saari sale ka jod." },
    { word: "Supplier", meaning: "Woh company ya shakhs jis se aap maal khareedte hain." },
    { word: "Order from supplier", meaning: "Items ki list jo aap supplier se mangwate hain. Print ya PDF mein bheji jati hai." },
    { word: "Receive", meaning: "App ko batana ke mangwaya hua maal aa gaya. Stock utna barh jata hai." },
    { word: "Money owed (supplier)", meaning: "Supplier ke bill minus jo aap de chuke hain." },
    { word: "Return", meaning: "Customer cheez wapas laata hai. Stock barhta hai aur aap paisa wapas dete hain ya udhaar kam karte hain." },
    { word: "Backup", meaning: "Dukaan ke saare data ki aik file mein copy. Isay is PC se bahar mehfooz rakhein." },
    { word: "Restore", meaning: "Backup ko wapas lagana, jaise naye PC par. Is se mojooda data badal jata hai." },
    { word: "Login", meaning: "Email aur password jis se app khulti hai. Har shakhs ka apna hona chahiye." },
  ],
  questions: [
    { q: "Browser mein app nahi khul rahi.", a: "Shop POS icon par dobara double-click karein aur intezaar karein jab tak black window mein Ready na aa jaye. Phir http://localhost:1994 kholein. Agar “already running” likha aaye to bas yehi address kholein." },
    { q: "“Too many login attempts” likha aa raha hai.", a: "Kisi ne kai dafa ghalat password likha hai. 15 minute intezaar karein, ya black window band kar ke app dobara chalayein." },
    { q: "Cheez bech di lekin bill banana bhool gaya.", a: "Abhi unhi items ka bill bana dein, taake stock theek rahe." },
    { q: "Customer ne udhaar ka kuch hissa diya.", a: "Customers & Udhaar kholein, us ki raqam ke saath wale tick par click karein aur jitna diya woh likhein." },
    { q: "App ka stock shelf se mukhtalif hai.", a: "Items & Stock kholein, us item ki line par dabbe wale icon par click karein aur asal ginti likhein. Bohat saare items ginne ho to stock list print kar lein." },
    { q: "PC kharaab ho gaya. Kya mera data chala gaya?", a: "Nahi, agar aap ne backup rakha tha. Naye PC par app install karein, phir Shop Settings → Backup → Restore mein apna aakhri backup chunein." },
    { q: "Kya internet chahiye?", a: "Nahi. Sab kuch isi PC par rehta hai. Sirf pehli setup par app download karne ke liye internet chahiye." },
  ],
  keys: [
    { keys: "Enter", does: "Dhoonda hua item bill mein daal deta hai" },
    { keys: "↑  ↓", does: "Search list se doosra item chunein" },
    { keys: "Esc", does: "Search box saaf karta hai ya window band karta hai" },
    { keys: "Ctrl + K", does: "Item dhoondein ya kisi bhi page par jayein" },
  ],
};

export const GUIDE: Record<GuideLang, Guide> = { en, ur };
