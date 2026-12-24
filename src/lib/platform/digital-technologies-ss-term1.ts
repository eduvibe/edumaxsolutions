import { digitalTechnologiesJSS1Term1 } from "@/lib/platform/digital-technologies-jss1-term1";
import { digitalTechnologiesJSS23Term1 } from "@/lib/platform/digital-technologies-jss23-term1";

export type LessonCheck = {
  prompt: string;
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  feedback: string;
};

export type DigitalTechnologyLesson = {
  classLevel: "JSS1" | "JSS2" | "JSS3" | "SS1" | "SS2" | "SS3";
  week: number;
  title: string;
  outcome: string;
  objectives: string[];
  successCriteria: string[];
  competencies: string[];
  equipment: string[];
  intro: string;
  teachingPoints: { heading: string; detail: string }[];
  activity: { heading: string; instructions: string[] };
  starterQuiz: LessonCheck[];
  exitQuiz: LessonCheck[];
  videoUrl: null;
  videoStatus: "awaiting-curation";
};

const lesson = (data: Omit<DigitalTechnologyLesson, "videoUrl" | "videoStatus">): DigitalTechnologyLesson => ({
  ...data,
  videoUrl: null,
  videoStatus: "awaiting-curation",
});

// Original EduMax lesson drafts aligned to the supplied Nigerian SS1–SS3
// Digital Technologies, First Term scheme. The scheme remains the curriculum
// source of truth; these authored lesson experiences are keyed by class/week.
export const digitalTechnologiesSSTerm1: DigitalTechnologyLesson[] = [
  lesson({
    classLevel: "SS1", week: 1, title: "Introduction to Digital Technologies",
    outcome: "Explain what digital technologies are and assess how they shape learning, work and everyday life in Nigeria.",
    objectives: ["Define digital technology using examples.", "Distinguish a digital device from a digital service.", "Explain one benefit and one responsibility linked to a digital tool."],
    successCriteria: ["I can describe a digital system as devices, software, data and people working together.", "I can choose a suitable digital tool for a stated need and give a reason."],
    competencies: ["Digital literacy", "Problem solving", "Responsible technology use"],
    equipment: ["Board or paper", "Optional: a phone, calculator, radio or POS terminal to observe"],
    intro: "Think about the last time you used a phone, ATM, POS terminal, school computer or radio. What information went in, what did the tool do, and what came out?",
    teachingPoints: [
      { heading: "Digital technology", detail: "Digital technology uses electronic systems to create, process, store or communicate information represented as data. A device is only one part of a system: software, data, people and rules matter too." },
      { heading: "Tools and services", detail: "A smartphone is a device; a messaging app is software; a mobile network carries information; a digital payment is a service. Many systems combine all four." },
      { heading: "Benefits and responsibilities", detail: "Digital tools can improve access, speed, creativity and record keeping. Users must also protect accounts, check information, respect others and consider who may be excluded." },
    ],
    activity: { heading: "Map a familiar digital system", instructions: ["Choose a familiar example such as a school CBT, mobile money/POS payment or online class.", "List its device, software, information, people and connection (if any).", "Identify one benefit, one risk and one responsible action."] },
    starterQuiz: [
      { prompt: "Which item is the clearest example of a digital service rather than a physical device?", options: ["A mobile banking app", "A keyboard", "A projector screen", "A power cable"], answer: 0, feedback: "An app is software that provides a service; the others are physical equipment." },
      { prompt: "A school CBT system needs more than computers. Which combination best describes the system?", options: ["Devices, software, data and people", "Only a fast internet connection", "Only questions printed on paper", "A computer and its colour"], answer: 0, feedback: "A digital system combines technology, information and people following a process." },
    ],
    exitQuiz: [
      { prompt: "A POS terminal is used to pay for a purchase. Which statement is most accurate?", options: ["It is part of a digital system that processes payment data", "It stores no information and has no software", "It works only as a calculator", "It is an example of printed media"], answer: 0, feedback: "A POS terminal, payment software, transaction data and network/service form a digital payment system." },
      { prompt: "Which is a responsible action when using a digital service?", options: ["Share a one-time password with a caller", "Check the recipient and protect your sign-in details", "Use another person's account without permission", "Forward every message immediately"], answer: 1, feedback: "Protecting credentials and checking actions are core safe-use practices." },
    ],
  }),
  lesson({
    classLevel: "SS1", week: 2, title: "History and Evolution of Digital Technologies",
    outcome: "Describe important stages in the development of computing and explain how changes in size, speed, cost and connectivity affected society.",
    objectives: ["Place selected calculating and computing tools in a sensible historical sequence.", "Describe broad generations of electronic computers and their enabling technologies.", "Relate one technological change to a change in how people communicate or work."],
    successCriteria: ["I can compare an early calculating aid with a modern computer.", "I can explain that computing history is a progression, not a single invention."],
    competencies: ["Historical reasoning", "Systems thinking", "Digital literacy"],
    equipment: ["Timeline cards or paper", "Optional: images of an abacus, early computer, desktop, phone and cloud service"],
    intro: "If you had to calculate a long list without electricity, what would you use? How would the answer change if you needed to share the result with a class in another town?",
    teachingPoints: [
      { heading: "From aids to machines", detail: "Abaci and counting rods supported human calculation. Mechanical calculators automated some arithmetic; programmable electronic computers later followed instructions at high speed." },
      { heading: "Broad computer generations", detail: "School texts often group computer history by major hardware technologies: vacuum tubes, transistors, integrated circuits and microprocessors. These labels simplify a more complex history." },
      { heading: "Connected computing", detail: "Personal computers, mobile devices and networks made computing more widely available and connected. Modern systems also use cloud services and machine learning; these are developments, not replacements for every earlier technology." },
    ],
    activity: { heading: "Build a technology timeline", instructions: ["Arrange five examples: abacus, mechanical calculator, early electronic computer, personal computer and smartphone.", "For each transition, note one change in size, speed, access or connectivity.", "Add one Nigerian example of how wider access to computing changed a task, such as communication, banking or schoolwork."] },
    starterQuiz: [
      { prompt: "What was the main purpose of an abacus?", options: ["Support counting and arithmetic", "Connect computers to the internet", "Store digital photographs", "Run a modern operating system"], answer: 0, feedback: "An abacus is a manual calculating aid." },
      { prompt: "Why do historians group computers into generations?", options: ["To describe broad changes in underlying technology", "Because every computer in one year was identical", "To rank computers by colour", "To show that computers stopped changing"], answer: 0, feedback: "Generation labels summarize important technology shifts; they are broad categories." },
    ],
    exitQuiz: [
      { prompt: "Which statement best describes the shift from room-sized computers to personal devices?", options: ["Computing became smaller and more accessible to individuals", "All computers became mechanical", "Networks became impossible", "Software was no longer needed"], answer: 0, feedback: "Miniaturisation and lower cost helped bring computing to more people." },
      { prompt: "Which is the strongest historical explanation for a change in everyday computing?", options: ["A new technology made devices smaller, cheaper or better connected", "People stopped needing information", "Electricity replaced all software", "Every new device has identical uses"], answer: 0, feedback: "Technological shifts change what systems can do and who can access them." },
    ],
  }),
  lesson({
    classLevel: "SS1", week: 3, title: "Number Systems",
    outcome: "Represent whole numbers in decimal and binary and explain why digital systems use binary states.",
    objectives: ["Identify the base and place values of binary, decimal, octal and hexadecimal numbers.", "Convert small whole numbers between decimal and binary and interpret simple octal and hexadecimal values.", "Explain the relationship between binary digits and two-state electronic circuits."],
    successCriteria: ["I can expand a binary number using powers of two and identify the base of a written value.", "I can check a conversion by converting the result back."],
    competencies: ["Computational thinking", "Mathematical reasoning", "Data representation"],
    equipment: ["Paper and pencil", "Optional: two-colour counters or a calculator for checking"],
    intro: "A switch can be open or closed. How could a sequence of two-state switches represent a number?",
    teachingPoints: [
      { heading: "Place value and base", detail: "Decimal is base ten, binary base two, octal base eight and hexadecimal base sixteen. Each position is a power of its base; hexadecimal uses 0–9 and A–F for values ten to fifteen." },
      { heading: "Read a value in its base", detail: "For 1011₂, add the place values with a 1: 8 + 0 + 2 + 1 = 11₁₀. Also, 17₈ = 1×8 + 7 = 15₁₀, while 1F₁₆ = 1×16 + 15 = 31₁₀. A subscript identifies the base." },
      { heading: "Convert and check", detail: "Repeatedly divide a decimal value by the target base and read the remainders from last to first. For binary, place-value subtraction is another useful check. Convert a result back to verify it." },
    ],
    activity: { heading: "Compare four number bases", instructions: ["Write binary place values 8, 4, 2, 1 and represent decimal 13.", "Expand 17₈ and 1F₁₆ into decimal using place values.", "Swap a binary value with a partner, convert it and check by converting back."] },
    starterQuiz: [
      { prompt: "What is the base of the binary number system?", options: ["2", "8", "10", "16"], answer: 0, feedback: "Binary uses two symbols, 0 and 1, so its base is two." },
      { prompt: "In binary, what is the place value immediately to the left of 1?", options: ["2", "10", "8", "16"], answer: 0, feedback: "Binary place values double: 1, 2, 4, 8, …" },
    ],
    exitQuiz: [
      { prompt: "What is 1010₂ in decimal?", options: ["10", "8", "12", "5"], answer: 0, feedback: "8 + 0 + 2 + 0 = 10." },
      { prompt: "What is 17₈ in decimal?", options: ["15", "17", "9", "24"], answer: 0, feedback: "17₈ = 1×8 + 7 = 15₁₀." },
    ],
  }),
  lesson({
    classLevel: "SS1", week: 4, title: "Computer Hardware",
    outcome: "Classify common computer hardware by function and recommend suitable input, processing, output and storage devices for a task.",
    objectives: ["Distinguish input, processing, output and storage functions.", "Classify common peripherals and system components.", "Explain how device choice depends on the user's task and context."],
    successCriteria: ["I can trace data through input, processing, output and storage.", "I can choose equipment for a school task and justify the choice."],
    competencies: ["Systems thinking", "Problem solving", "Digital literacy"],
    equipment: ["Board or paper", "Optional: computer parts or pictures of keyboard, microphone, CPU, screen, printer and drive"],
    intro: "A school wants to record attendance and print a report. What equipment is needed to enter names, process the list, save it and share the result?",
    teachingPoints: [
      { heading: "Input and processing", detail: "Input devices capture data (keyboard, touchscreen, microphone, scanner). The processor executes instructions and coordinates work with memory." },
      { heading: "Output", detail: "Output devices present results: a monitor displays, speakers play sound and a printer produces hard copy. One device can provide more than one type of output." },
      { heading: "Storage and peripherals", detail: "Storage keeps data for later use; RAM is temporary working memory, while an SSD, hard drive or flash drive retains files when power is off. Peripherals connect to a computer to extend its functions." },
    ],
    activity: { heading: "Design a low-cost school computer setup", instructions: ["For attendance and report printing, list one suitable input, processing, output and storage component.", "Explain what each component does to the attendance data.", "Suggest an alternative for a school with unreliable power or limited internet; explain the trade-off."] },
    starterQuiz: [
      { prompt: "Which device is mainly used to enter spoken audio into a computer?", options: ["Microphone", "Monitor", "Projector", "Speaker"], answer: 0, feedback: "A microphone captures sound as input." },
      { prompt: "Which component temporarily holds data and instructions currently in use?", options: ["RAM", "Printer", "Keyboard", "Power cable"], answer: 0, feedback: "RAM is working memory; its contents are normally lost when power is removed." },
    ],
    exitQuiz: [
      { prompt: "A student scans a paper form, edits it and prints a result. Which sequence fits the main functions?", options: ["Input → processing → output", "Output → storage → input", "Processing → output → input", "Storage → input → processing"], answer: 0, feedback: "The scanner inputs data, the computer processes it, then the printer outputs the result." },
      { prompt: "Which device is most suitable for carrying a file between offline computers?", options: ["USB flash drive", "Projector", "Microphone", "Webcam"], answer: 0, feedback: "A flash drive is portable secondary storage." },
    ],
  }),
  lesson({
    classLevel: "SS1", week: 6, title: "Computer Software",
    outcome: "Explain the roles of system, application and utility software and select suitable software for a practical need.",
    objectives: ["Differentiate system software from application software.", "Describe the purpose of utility software.", "Match common tasks to appropriate software categories."],
    successCriteria: ["I can explain how an operating system supports applications.", "I can classify examples and give a reason for each classification."],
    competencies: ["Systems thinking", "Digital literacy", "Decision making"],
    equipment: ["Board or paper", "Optional: screenshots or icons of a browser, word processor and security utility"],
    intro: "A computer has hardware, but what tells it how to start, manage files and run a word processor?",
    teachingPoints: [
      { heading: "System software", detail: "System software manages the computer and provides services for other programs. Operating systems manage memory, files, devices, users and applications." },
      { heading: "Application software", detail: "Applications help users complete tasks: writing, browsing, drawing, calculating, communicating or editing media." },
      { heading: "Utility software", detail: "Utilities support maintenance and protection, for example backup, compression, diagnostics or malware scanning. Install software only from trusted sources and follow school rules." },
    ],
    activity: { heading: "Choose a software toolkit", instructions: ["Plan the software a student needs to write a report with a chart and share it safely.", "Sort each choice into system software, application software or utility software.", "Explain why one free or offline option may be more suitable where data or power is limited."] },
    starterQuiz: [
      { prompt: "Which category does a word processor belong to?", options: ["Application software", "System software only", "A storage device", "A network cable"], answer: 0, feedback: "A word processor helps a user perform a task, so it is application software." },
      { prompt: "What is a main responsibility of an operating system?", options: ["Manage hardware and provide services to applications", "Print every document automatically", "Replace all user decisions", "Create internet access without a network"], answer: 0, feedback: "An operating system manages computer resources and provides a platform for applications." },
    ],
    exitQuiz: [
      { prompt: "A backup utility is best classified as software that…", options: ["supports maintenance of the system", "is a physical input device", "is always the operating system", "replaces data storage"], answer: 0, feedback: "Backup tools are utilities that help protect and maintain data." },
      { prompt: "Which statement describes the relationship between an OS and an application?", options: ["The OS manages resources that applications use", "An application is always the computer's processor", "The OS is a type of monitor", "Applications cannot use files"], answer: 0, feedback: "The OS provides common services and manages resources for applications." },
    ],
  }),
  lesson({
    classLevel: "SS1", week: 8, title: "Operating Systems",
    outcome: "Describe core operating-system functions and compare operating systems for different devices and user needs.",
    objectives: ["Explain the OS role as an interface between users, applications and hardware.", "Identify file, memory, process, device and user-management functions.", "Compare desktop, mobile and server operating-system contexts."],
    successCriteria: ["I can trace a user's request through an application and operating system to hardware.", "I can justify an OS choice using compatibility, security and accessibility needs."],
    competencies: ["Systems thinking", "Cybersecurity awareness", "Evaluation"],
    equipment: ["Board or paper", "Optional: a computer or phone to inspect settings and file management"],
    intro: "When you tap Save, several parts of the computer work together. Which one decides where the file goes and which app can use it?",
    teachingPoints: [
      { heading: "Resource management", detail: "The operating system schedules processes, allocates memory, manages files and coordinates input/output devices." },
      { heading: "User interface and accounts", detail: "The OS provides interfaces and user accounts. Permissions help limit which people and programs can access files or settings." },
      { heading: "Different contexts", detail: "Desktop operating systems such as Windows, macOS and Linux, and mobile systems such as Android and iOS, share ideas but serve different devices and needs. Server operating systems support network services. Updates should be planned and obtained from trusted sources." },
    ],
    activity: { heading: "Observe an operating system", instructions: ["On an available device, identify one file-management feature and one user/security setting.", "Describe what happens when you open a file in an application.", "Compare the device's OS needs with those of a school computer lab or web server."] },
    starterQuiz: [
      { prompt: "Which software coordinates access to a computer's processor and memory?", options: ["Operating system", "Spreadsheet chart", "Image file", "Keyboard layout"], answer: 0, feedback: "The operating system coordinates system resources." },
      { prompt: "Why are user permissions useful?", options: ["They control access to files and system actions", "They make every file public", "They replace passwords with no security", "They increase screen brightness"], answer: 0, feedback: "Permissions help control what users and programs may access or change." },
    ],
    exitQuiz: [
      { prompt: "An application cannot print until the OS and printer driver communicate with the printer. This illustrates…", options: ["device and resource management", "a spreadsheet formula", "data compression only", "a keyboard shortcut"], answer: 0, feedback: "The OS and driver coordinate application requests with hardware." },
      { prompt: "A school should install an OS update from…", options: ["the device maker's trusted update channel", "an unknown file-sharing message", "any pop-up that promises free data", "a classmate's unverified flash drive"], answer: 0, feedback: "Use trusted update channels and follow school IT guidance." },
    ],
  }),
  lesson({
    classLevel: "SS1", week: 9, title: "Computer Maintenance and Safety",
    outcome: "Apply safe, preventive practices to protect computer users, equipment and data.",
    objectives: ["Identify environmental, electrical, ergonomic and data risks.", "Choose preventive maintenance actions for a computer workspace.", "Demonstrate safe response to a fault without risking people or equipment."],
    successCriteria: ["I can explain why a maintenance action reduces a specific risk.", "I know when to stop and report a fault to a responsible adult or technician."],
    competencies: ["Safety", "Cybersecurity awareness", "Responsible problem solving"],
    equipment: ["Classroom safety scenario cards", "Board or paper"],
    intro: "A computer lab has tangled cables, dust near vents and drinks beside keyboards. Which problem should be addressed first, and why?",
    teachingPoints: [
      { heading: "Physical and electrical safety", detail: "Keep liquids away, provide airflow, avoid overloaded sockets and damaged cables, and switch off equipment before approved cleaning. Never open a power supply or repair mains equipment as a student." },
      { heading: "Ergonomics and environment", detail: "Use suitable posture, lighting and breaks. Keep devices dry, ventilated and protected from dust, heat and impact; handle plugs and equipment carefully." },
      { heading: "Preventive digital care", detail: "Use strong unique passphrases, screen locks, trusted updates, malware protection and regular backups. Report suspicious messages or faults rather than experimenting with unsafe fixes." },
    ],
    activity: { heading: "Run a safe-lab inspection", instructions: ["Review a classroom or a drawn lab plan and identify three hazards.", "For each hazard, propose a preventive action and name who should carry it out.", "Create a short student checklist for before and after using a shared computer."] },
    starterQuiz: [
      { prompt: "What should a student do after noticing a frayed power cable?", options: ["Stop using it and report it to the responsible adult", "Cover it with paper and continue", "Touch the exposed wire to test it", "Pour water nearby to cool it"], answer: 0, feedback: "Stop using damaged electrical equipment and report it; do not attempt unsafe repairs." },
      { prompt: "Why should computer ventilation openings remain clear?", options: ["Airflow helps prevent overheating", "It makes files smaller", "It improves password strength", "It replaces backups"], answer: 0, feedback: "Clear airflow helps remove heat from equipment." },
    ],
    exitQuiz: [
      { prompt: "Which is a preventive data-maintenance practice?", options: ["Keep a recent backup in a separate safe location", "Use one shared password for everyone", "Ignore update warnings forever", "Save every file only on the desktop"], answer: 0, feedback: "Backups reduce the impact of device failure or accidental deletion." },
      { prompt: "A computer becomes unusually hot and shuts down. What is the safest first response?", options: ["Stop using it, let it cool safely and report the issue", "Block its vents to stop dust", "Open the power supply", "Keep restarting it repeatedly"], answer: 0, feedback: "Protect people and equipment; stop and report rather than performing risky repairs." },
    ],
  }),
  lesson({
    classLevel: "SS1", week: 10, title: "Data Representation",
    outcome: "Explain how digital systems represent text, numbers, images and sound as binary data and distinguish units of digital storage.",
    objectives: ["Relate bits and bytes to binary states.", "Explain how character codes represent text and pixels represent images.", "Describe how sampling represents sound and compare common data-size units."],
    successCriteria: ["I can explain that different media become encoded data.", "I can estimate how resolution or duration affects a file's size."],
    competencies: ["Data literacy", "Computational thinking", "Mathematical reasoning"],
    equipment: ["Paper and pencil", "Optional: a simple pixel grid and a short recorded sound"],
    intro: "A phone can store a song, a photo and a message. How can the same device store such different kinds of information?",
    teachingPoints: [
      { heading: "Bits and bytes", detail: "A bit stores one binary value, 0 or 1. A byte contains eight bits. File sizes are commonly described using bytes and larger units; exact decimal or binary conventions depend on context." },
      { heading: "Text and images", detail: "Character encodings such as ASCII and Unicode map symbols to numeric codes. A raster image stores pixel colour values; more pixels or more colour detail usually requires more data before compression." },
      { heading: "Sound and compression", detail: "Digital audio samples a sound wave over time and encodes measurements. Resolution, sample rate, duration and compression affect file size and quality." },
    ],
    activity: { heading: "Encode a tiny picture", instructions: ["Draw a 5 × 5 grid and use 1 for a dark square and 0 for a light square.", "Write each row as five bits and exchange it with a partner to recreate.", "Discuss how increasing image size or colour detail changes the amount of data needed."] },
    starterQuiz: [
      { prompt: "How many bits are in one byte?", options: ["8", "2", "10", "16"], answer: 0, feedback: "One byte contains eight bits." },
      { prompt: "In a simple black-and-white pixel grid, what could each pixel be represented by?", options: ["A binary value such as 0 or 1", "A keyboard key only", "A network cable", "A paragraph of text"], answer: 0, feedback: "A simple two-colour pixel can be encoded with one binary choice." },
    ],
    exitQuiz: [
      { prompt: "If an image has more pixels and the same colour depth, what usually happens to its uncompressed data size?", options: ["It increases", "It always becomes zero", "It cannot be stored digitally", "It turns into sound"], answer: 0, feedback: "More pixels require more values to represent, before compression." },
      { prompt: "What does a character encoding do?", options: ["Maps text symbols to numeric codes", "Cools the processor", "Connects a printer to power", "Removes every file from storage"], answer: 0, feedback: "Encoding allows digital systems to represent characters as data." },
    ],
  }),

  lesson({
    classLevel: "SS2", week: 1, title: "Review of SS1 Digital Technology Foundations",
    outcome: "Retrieve and apply core SS1 knowledge of hardware, software, data, networks and safe use to solve a new digital task.",
    objectives: ["Recall key terms from SS1 digital foundations.", "Trace data through a computer system.", "Identify a safe and suitable tool for a scenario."],
    successCriteria: ["I can explain a system using accurate hardware and software terms.", "I can justify a safe choice using the needs of the task."],
    competencies: ["Retrieval practice", "Systems thinking", "Responsible technology use"],
    equipment: ["Paper or board", "Optional: scenario cards"],
    intro: "A school wants to collect, analyse and present attendance data. Which SS1 ideas will help you design a reliable and safe workflow?",
    teachingPoints: [
      { heading: "Recall connected concepts", detail: "Hardware provides physical input, processing, output and storage. System software manages resources; applications support user tasks." },
      { heading: "Data in a system", detail: "Data is entered, processed, stored and communicated. Formats such as text, numbers, images and sound require digital representation." },
      { heading: "Safe and effective practice", detail: "Choose tools for the task, protect accounts and data, check information, keep backups and follow school safety rules." },
    ],
    activity: { heading: "Plan an attendance workflow", instructions: ["Sketch how a teacher records attendance and produces a weekly summary.", "Label input, processing, storage and output; identify the software involved.", "Add two safeguards for accuracy, privacy or device safety."] },
    starterQuiz: [
      { prompt: "Which part of a system performs calculations on entered attendance data?", options: ["Processing", "Output only", "A printed page", "A power socket"], answer: 0, feedback: "Processing transforms input data into useful information." },
      { prompt: "Which is the strongest protection for a shared attendance file?", options: ["Use appropriate access permissions and a backup", "Post it publicly", "Use the same password for all learners", "Delete the original after one use"], answer: 0, feedback: "Access control and backups protect availability and confidentiality." },
    ],
    exitQuiz: [
      { prompt: "A spreadsheet calculates class totals from marks. The spreadsheet is…", options: ["application software", "input hardware", "an operating system", "a network topology"], answer: 0, feedback: "A spreadsheet is an application used to process and analyse data." },
      { prompt: "Why should a student check a digital result before sharing it?", options: ["Data entry and processing errors can affect the result", "Digital systems are always wrong", "Checking removes the need for privacy", "Every file is automatically public"], answer: 0, feedback: "Validation helps catch errors before information is relied on or shared." },
    ],
  }),
  lesson({
    classLevel: "SS2", week: 2, title: "Advanced Word Processing",
    outcome: "Produce a well-structured document using styles, page layout, tables and mail merge while checking accessibility and accuracy.",
    objectives: ["Use styles and section/page layout for a multi-page document.", "Create and format a table for structured information.", "Explain the data source and steps needed for a safe mail merge."],
    successCriteria: ["I can make a document consistent using styles rather than manual formatting alone.", "I can preview a merge and protect recipient information."],
    competencies: ["Productivity", "Communication", "Privacy and data ethics"],
    equipment: ["Word processor (offline or online)", "Sample, fictional recipient data"],
    intro: "A school needs to prepare consistent invitation letters for a parents' meeting. How can one template create many accurate letters without exposing family data?",
    teachingPoints: [
      { heading: "Structure and styles", detail: "Heading styles create a navigable structure and support consistent formatting. Page breaks, margins, headers and footers control layout." },
      { heading: "Tables and accessibility", detail: "Tables organize related data; use clear headers and avoid using tables only to position page elements. Use readable contrast and descriptive text." },
      { heading: "Mail merge", detail: "A merge combines a template with a data source. Check field names, preview every record and restrict access to personal information." },
    ],
    activity: { heading: "Build a safe meeting-letter workflow", instructions: ["Create a one-page template with a title, headings and a short meeting table.", "Use fictional names and a small data table to insert a greeting field.", "Preview all records, correct a deliberate mismatch and explain how you would protect the real list."] },
    starterQuiz: [
      { prompt: "What is a key advantage of using heading styles?", options: ["Consistent structure and easier navigation", "They automatically verify every fact", "They replace the need to save", "They encrypt every document"], answer: 0, feedback: "Styles make document hierarchy consistent and can support navigation and assistive tools." },
      { prompt: "What should be used in a mail-merge practice before real parent data?", options: ["Fictional sample records", "A public list of phone numbers", "A shared password", "No data source"], answer: 0, feedback: "Use synthetic data while practising; protect real personal information." },
    ],
    exitQuiz: [
      { prompt: "Before sending a merged letter, what is the best next step?", options: ["Preview records and verify fields and recipients", "Send immediately without review", "Publish the data source online", "Delete the template"], answer: 0, feedback: "Previewing catches field and recipient errors before distribution." },
      { prompt: "Which design choice improves document accessibility?", options: ["Use meaningful headings and readable contrast", "Use colour alone to show every meaning", "Make body text extremely small", "Use blank spaces instead of headings"], answer: 0, feedback: "Structure and readable contrast make documents easier for more people to use." },
    ],
  }),
  lesson({
    classLevel: "SS2", week: 3, title: "Advanced Spreadsheets I: Analysis and Pivot Tables",
    outcome: "Summarise a structured dataset and use suitable formulas and pivot tables to answer a practical question.",
    objectives: ["Check a dataset for clear fields, consistent entries and missing values.", "Use appropriate formulas and references in a spreadsheet.", "Create and interpret a pivot table or equivalent summary."],
    successCriteria: ["I can explain what a summary tells us and what it does not tell us.", "I can check totals against source data."],
    competencies: ["Data literacy", "Mathematical reasoning", "Critical thinking"],
    equipment: ["Spreadsheet software", "Small fictional dataset of school-club activities or class resources"],
    intro: "A long list of club attendance records is difficult to read. What summary would help a teacher compare participation by class and month?",
    teachingPoints: [
      { heading: "Prepare the data", detail: "Use one clear header row, one record per row and consistent formats. Identify missing, duplicate or implausible values before analysis." },
      { heading: "Formulas and references", detail: "Functions such as SUM, AVERAGE and COUNT summarize values. Relative and absolute references behave differently when formulas are copied." },
      { heading: "Pivot summaries", detail: "A pivot table groups and aggregates records by chosen fields. It answers a question about the data; it does not prove why a pattern occurred." },
    ],
    activity: { heading: "Find a participation pattern", instructions: ["Use a fictional dataset with class, activity, month and attendance columns.", "Check formats and missing values, then calculate a total and average.", "Summarize attendance by class and month; write one finding and one limitation."] },
    starterQuiz: [
      { prompt: "In a well-structured table, what should each row usually represent?", options: ["One record or observation", "A different font colour", "A formula copied from another sheet", "An empty spacer"], answer: 0, feedback: "One row per record makes sorting, filtering and analysis more reliable." },
      { prompt: "What is a pivot table mainly used for?", options: ["Grouping and summarising structured data", "Drawing every image in a workbook", "Replacing the source dataset", "Protecting a computer from malware"], answer: 0, feedback: "Pivot tables summarize data across selected categories." },
    ],
    exitQuiz: [
      { prompt: "A pivot table shows higher attendance in one month. What can you safely conclude?", options: ["The recorded attendance was higher; investigate before claiming why", "The month caused every learner to attend", "The source data cannot contain errors", "The result proves the activity is better"], answer: 0, feedback: "A summary describes recorded data; causation needs more evidence." },
      { prompt: "Why should totals be checked against source records?", options: ["To detect data or formula errors", "To make the spreadsheet colourful", "To remove all formulas", "To prevent learners from reading it"], answer: 0, feedback: "Cross-checking supports accuracy and trust in the result." },
    ],
  }),
  lesson({
    classLevel: "SS2", week: 4, title: "Advanced Spreadsheets II: Models and Scenarios",
    outcome: "Build and test a transparent spreadsheet model and compare scenarios without presenting estimates as guaranteed facts.",
    objectives: ["Identify inputs, formulas and outputs in a simple model.", "Use relative/absolute references and validation appropriately.", "Compare scenarios and communicate assumptions and uncertainty."],
    successCriteria: ["I can trace how a changed input affects an output.", "I can state model assumptions and test an alternative case."],
    competencies: ["Modelling", "Data literacy", "Ethical communication"],
    equipment: ["Spreadsheet software", "Fictional school-event budget values"],
    intro: "A class is planning a low-cost event. Ticket income and costs are uncertain. How can a spreadsheet help compare options without promising an exact outcome?",
    teachingPoints: [
      { heading: "Model structure", detail: "Separate inputs, calculations and outputs. Label units, assumptions and sources; protect formulas from accidental changes where appropriate." },
      { heading: "References and validation", detail: "Absolute references can keep a rate or assumption fixed when a formula is copied. Data validation can restrict entries to sensible values." },
      { heading: "Scenario analysis", detail: "Change one or more assumptions to explore possible outcomes. A scenario is conditional on its inputs, not a prediction or guarantee." },
    ],
    activity: { heading: "Compare event-budget scenarios", instructions: ["Create input cells for expected attendance, ticket contribution and costs using fictional values.", "Calculate income, total cost and balance; label all units.", "Compare low, expected and high attendance cases, then list assumptions and one uncertainty."] },
    starterQuiz: [
      { prompt: "In a spreadsheet model, what is an assumption?", options: ["An input chosen for a calculation", "A guaranteed result", "A printer setting", "A file extension"], answer: 0, feedback: "Assumptions are inputs that the model uses; they should be visible and justified." },
      { prompt: "Why use an absolute reference for a fixed rate cell?", options: ["So the reference stays fixed when a formula is copied", "So the rate changes randomly", "So formulas become images", "So the file cannot be opened"], answer: 0, feedback: "Absolute references lock a cell reference during copying." },
    ],
    exitQuiz: [
      { prompt: "A budget model shows a positive balance only if 200 people attend. What should the report say?", options: ["The result depends on the attendance assumption; test other cases", "A profit is guaranteed", "The spreadsheet proves attendance", "Costs can be ignored"], answer: 0, feedback: "Scenario outputs are conditional and should be reported with assumptions." },
      { prompt: "Which tool can reduce invalid entries in an input cell?", options: ["Data validation", "A slide transition", "A speaker", "A page margin"], answer: 0, feedback: "Validation can restrict entries to a defined range or list." },
    ],
  }),
  lesson({
    classLevel: "SS2", week: 6, title: "Advanced Presentation Tools",
    outcome: "Create a clear, accessible presentation that uses relevant media and purposeful transitions to communicate evidence.",
    objectives: ["Structure a presentation for a defined audience and purpose.", "Integrate media and charts with attribution and readable design.", "Use animation and transitions selectively and test accessibility."],
    successCriteria: ["I can explain why each visual belongs on a slide.", "I can cite the source of reused media and present data without distortion."],
    competencies: ["Communication", "Media literacy", "Creativity and attribution"],
    equipment: ["Presentation software", "A small teacher-provided or fictional dataset", "Optional: offline images"],
    intro: "Your class has five minutes to explain a school improvement idea. What should the audience remember when they leave?",
    teachingPoints: [
      { heading: "Purpose and story", detail: "Plan an opening, a small number of supporting points and a clear conclusion. Slides should support the speaker, not become a wall of text." },
      { heading: "Media and evidence", detail: "Use charts that match the data, label axes and preserve context. Use media you have permission to use and attribute its creator/source." },
      { heading: "Motion and access", detail: "Transitions and animations should clarify sequence, not distract. Provide readable contrast, meaningful headings and verbal descriptions of important visuals." },
    ],
    activity: { heading: "Make a three-slide evidence pitch", instructions: ["Create a title/problem slide, an evidence slide and a recommendation slide.", "Use one chart from a small dataset and add a source note.", "Present to a partner; ask them to identify the main message and one accessibility improvement."] },
    starterQuiz: [
      { prompt: "What is the main purpose of a presentation slide?", options: ["Support a message for a particular audience", "Display as much text as possible", "Replace every spoken explanation", "Hide the source of information"], answer: 0, feedback: "Slides should help an audience understand the speaker's message." },
      { prompt: "What should you do before reusing an image from the internet?", options: ["Check permission/licence and provide attribution as required", "Assume every image is free", "Remove the creator's name", "Claim that you made it"], answer: 0, feedback: "Respect rights and follow the licence or permission terms." },
    ],
    exitQuiz: [
      { prompt: "A chart uses a cropped axis that exaggerates a small difference. What is the main issue?", options: ["It can mislead the audience", "It improves accuracy", "It makes the data private", "It is required for every chart"], answer: 0, feedback: "Visual choices can distort evidence; label and scale charts honestly." },
      { prompt: "Which transition choice is most effective for a formal presentation?", options: ["Use motion only when it supports meaning", "Use a different distracting effect on every slide", "Make every slide flash", "Animate all text at once"], answer: 0, feedback: "Purposeful, restrained motion keeps attention on the content." },
    ],
  }),
  lesson({
    classLevel: "SS2", week: 8, title: "Web Design I: HTML and CSS Foundations",
    outcome: "Explain the roles of HTML and CSS and create a simple, semantic web page using a local editor.",
    objectives: ["Describe HTML as structure and CSS as presentation.", "Use basic semantic elements and attributes.", "Apply a small set of CSS rules and check readability."],
    successCriteria: ["I can create a page with a title, heading, paragraph and link.", "I can explain how a CSS rule changes presentation without changing meaning."],
    competencies: ["Computational thinking", "Web literacy", "Creativity"],
    equipment: ["Text editor", "Web browser", "Offline-capable computer if available; paper alternative"],
    intro: "A browser displays a school club page. Which parts describe the page's meaning, and which parts control its appearance?",
    teachingPoints: [
      { heading: "HTML structure", detail: "HTML elements mark content and meaning: headings, paragraphs, lists, links and images. Semantic structure helps people and software understand a page." },
      { heading: "Attributes and links", detail: "Attributes provide additional information, such as a link destination or image description. Use meaningful link text and useful alternative text." },
      { heading: "CSS presentation", detail: "CSS rules select elements and set properties such as colour, spacing and type. Keep text readable and avoid communicating meaning only through colour." },
    ],
    activity: { heading: "Create a school-club page", instructions: ["Draft a page title, heading, short description and a list of meeting details.", "Mark the semantic HTML elements you would use; write the skeleton on paper if no computer is available.", "Add CSS choices for readable contrast and spacing, then peer-check link text and image descriptions."] },
    starterQuiz: [
      { prompt: "What is HTML mainly used to describe?", options: ["The structure and meaning of page content", "The computer's battery level", "A spreadsheet formula", "A network password"], answer: 0, feedback: "HTML structures web content and can express its meaning." },
      { prompt: "What is CSS mainly used for?", options: ["Presentation and visual styling", "Storing every user password", "Replacing all HTML content", "Sending electricity to a monitor"], answer: 0, feedback: "CSS controls presentation such as colour, layout and typography." },
    ],
    exitQuiz: [
      { prompt: "Which link text is most accessible?", options: ["Read the school club timetable", "Click here", "This", "More"], answer: 0, feedback: "Descriptive text explains the link destination." },
      { prompt: "What should alternative text do for a meaningful image?", options: ["Describe its purpose or relevant information", "Repeat the file name", "Be the word 'image' for every case", "Replace the page heading"], answer: 0, feedback: "Alt text communicates relevant image information to people who cannot see it." },
    ],
  }),
  lesson({
    classLevel: "SS2", week: 9, title: "Web Design II: Build and Test a Simple Website",
    outcome: "Plan, build and test a small multi-page website with consistent navigation and responsive, accessible presentation.",
    objectives: ["Organize pages and assets in a simple site structure.", "Create working internal links and consistent navigation.", "Test the site on different screen sizes and correct common errors."],
    successCriteria: ["I can navigate every page and identify a broken link.", "I can describe one responsive and one accessibility check."],
    competencies: ["Design process", "Debugging", "Accessibility"],
    equipment: ["Text editor and browser", "Optional: phone or narrow-screen preview", "Paper storyboard"],
    intro: "A community reading group needs a small website that works on a phone as well as a school computer. What should visitors be able to find quickly?",
    teachingPoints: [
      { heading: "Plan the site", detail: "Define the audience, purpose and pages before coding. A simple site map helps organize the home, about and contact/information pages." },
      { heading: "Navigation and assets", detail: "Use consistent links and sensible file names. Keep related pages and images in clear folders; check relative paths carefully." },
      { heading: "Test and improve", detail: "Check links, headings, keyboard use, contrast and narrow screens. A responsive layout adapts to available space rather than forcing horizontal scrolling." },
    ],
    activity: { heading: "Prototype a three-page information site", instructions: ["Draw a site map for a reading group: Home, Activities and Contact.", "Write the navigation labels and sketch one screen at phone width.", "Use a checklist to test link meaning, heading order, contrast and overflow."] },
    starterQuiz: [
      { prompt: "Why create a site map before building a multi-page website?", options: ["To plan content and relationships among pages", "To make a browser install itself", "To encrypt every image automatically", "To remove the need for navigation"], answer: 0, feedback: "A site map clarifies page structure and how people will move through it." },
      { prompt: "What does responsive design aim to do?", options: ["Adapt layout to different screen sizes", "Make every page exactly one pixel wide", "Disable mobile access", "Replace all text with images"], answer: 0, feedback: "Responsive layouts adapt to the space available." },
    ],
    exitQuiz: [
      { prompt: "A navigation link leads to a missing page. What type of check found this?", options: ["Link/functionality testing", "Colour sampling", "Sound recording", "Data compression"], answer: 0, feedback: "Clicking through each route is a basic functionality test." },
      { prompt: "Which is a good first step when a page overflows on a phone?", options: ["Inspect widths and test a responsive layout", "Hide all headings", "Make every image larger", "Remove all page content"], answer: 0, feedback: "Check fixed widths and adapt layout to smaller screens." },
    ],
  }),
  lesson({
    classLevel: "SS2", week: 10, title: "Web Publishing and Hosting",
    outcome: "Explain how a website is published and compare domain, hosting, security and maintenance choices for a small project.",
    objectives: ["Distinguish a domain name from web hosting.", "Describe a basic publish-and-test workflow.", "Identify security, privacy, cost and maintenance questions before launch."],
    successCriteria: ["I can explain where a site's files live and how visitors reach them.", "I can create a launch checklist that includes privacy and ongoing maintenance."],
    competencies: ["Web literacy", "Cybersecurity", "Project planning"],
    equipment: ["Site map from previous lesson", "Board or paper", "Optional: approved school-hosting demo"],
    intro: "Your club website works on one computer. What must happen before a learner in another town can visit it?",
    teachingPoints: [
      { heading: "Domain and hosting", detail: "A domain is a human-readable name; hosting provides infrastructure that serves site files or application responses. DNS helps direct a name to the service." },
      { heading: "Publishing workflow", detail: "Review content and permissions, configure the service, publish through an approved process, then test the live address, links and performance." },
      { heading: "Security and care", detail: "Use HTTPS, minimize personal data, control account access, keep software maintained and plan backups. A published site needs an owner and ongoing review." },
    ],
    activity: { heading: "Write a safe launch checklist", instructions: ["List the audience, site owner, domain, hosting and publishing method for a fictional school club.", "Add checks for permissions, personal information, HTTPS, links and mobile display.", "Name who will update the site and how often it should be reviewed."] },
    starterQuiz: [
      { prompt: "What does web hosting provide?", options: ["A service that stores or serves website resources", "A guaranteed audience", "A replacement for website content", "A physical keyboard"], answer: 0, feedback: "Hosting provides infrastructure for making a site available." },
      { prompt: "What is a domain name used for?", options: ["A readable name people can use to reach a service", "A type of spreadsheet cell", "A backup copy of every file", "A screen-resolution setting"], answer: 0, feedback: "A domain is a human-readable address associated with internet services." },
    ],
    exitQuiz: [
      { prompt: "Which item belongs on a responsible website launch checklist?", options: ["Check permissions and remove unnecessary personal data", "Publish every draft immediately", "Share the admin password publicly", "Ignore broken links"], answer: 0, feedback: "Privacy and permission checks should happen before publication." },
      { prompt: "Why is HTTPS important for a website?", options: ["It helps protect data in transit between browser and site", "It guarantees every page is accurate", "It replaces all access controls", "It makes maintenance unnecessary"], answer: 0, feedback: "HTTPS protects the connection; it does not by itself guarantee trustworthy content." },
    ],
  }),

  lesson({
    classLevel: "SS3", week: 1, title: "Review of SS2 Digital Technologies",
    outcome: "Connect prior learning in programming, web design, data and cybersecurity to plan a new digital solution.",
    objectives: ["Retrieve key ideas from SS2 topics.", "Break a user need into data, processes and outputs.", "Select a safe, testable approach and explain trade-offs."],
    successCriteria: ["I can identify the user, inputs, processing and outputs of a solution.", "I can state a security or privacy safeguard before implementation."],
    competencies: ["Retrieval practice", "Computational thinking", "Responsible innovation"],
    equipment: ["Paper or board", "Optional: a previous web/programming project"],
    intro: "A community group needs a simple way to publish event information and collect interest without exposing private details. Which SS2 ideas will you reuse?",
    teachingPoints: [
      { heading: "Plan before building", detail: "Clarify the user and problem, list inputs and outputs, and split the work into smaller steps that can be tested." },
      { heading: "Build on prior skills", detail: "Programming uses data, variables, conditions and functions. Websites use structure and styling. Data analysis depends on clean inputs and suitable summaries." },
      { heading: "Protect people", detail: "Collect only necessary information, restrict access and communicate how data will be used. Test a solution with fictional data first." },
    ],
    activity: { heading: "Sketch a privacy-aware event page", instructions: ["Describe what visitors need to know and what information, if any, they need to submit.", "Draw the page flow and identify data inputs, validation and outputs.", "Remove unnecessary personal-data fields and list two tests using fictional data."] },
    starterQuiz: [
      { prompt: "What should be clarified before choosing a technical solution?", options: ["The user's need and the problem to solve", "The animation style only", "The colour of every cable", "The number of passwords to share"], answer: 0, feedback: "A clear user need guides design and prevents unnecessary features." },
      { prompt: "Why test a form with fictional data first?", options: ["To check behaviour without exposing real personal information", "To publish private data sooner", "To avoid checking errors", "To make the form inaccessible"], answer: 0, feedback: "Synthetic data supports safe testing." },
    ],
    exitQuiz: [
      { prompt: "A form requests a learner's home address for a public event RSVP. What is the best design response?", options: ["Remove it unless it is necessary and explain any data use", "Make it public by default", "Ask for passwords too", "Store it forever without access controls"], answer: 0, feedback: "Data minimization reduces privacy risk." },
      { prompt: "What does breaking a problem into smaller testable tasks demonstrate?", options: ["Computational thinking", "Screen resolution", "Data compression", "Copyright transfer"], answer: 0, feedback: "Decomposition is a core problem-solving practice in computing." },
    ],
  }),
  lesson({
    classLevel: "SS3", week: 2, title: "Advanced Programming I: Functions and Collections",
    outcome: "Design modular programs using functions and arrays or lists, then test behaviour with representative data.",
    objectives: ["Explain how functions support decomposition and reuse.", "Use a list/array to store related values.", "Trace iteration and test boundary cases."],
    successCriteria: ["I can define a function's inputs, work and output.", "I can predict a loop over a list and test empty, typical and boundary cases."],
    competencies: ["Computational thinking", "Programming", "Testing and debugging"],
    equipment: ["Pseudocode or a programming environment", "Paper for trace tables"],
    intro: "A school club needs to total contributions from many members. How can one reusable instruction process a list instead of repeating the same code line by line?",
    teachingPoints: [
      { heading: "Functions", detail: "A function names a reusable operation. Parameters provide inputs; a return value or output communicates a result. Clear names and single responsibilities improve readability." },
      { heading: "Lists and arrays", detail: "A collection stores related values under one name. Programs use an index or iteration to access items; index ranges differ by language." },
      { heading: "Testing", detail: "Trace a small example by hand. Test an empty list, one value, repeated values and a boundary case. Handle invalid input deliberately." },
    ],
    activity: { heading: "Design a contribution total", instructions: ["Write pseudocode for a function that receives a list of contributions and returns a total.", "Trace it with [100, 250, 0] and with an empty list.", "Add a check for invalid negative entries and explain the rule you chose."] },
    starterQuiz: [
      { prompt: "Why place a repeated calculation in a function?", options: ["To reuse and test one named operation", "To make the program impossible to read", "To remove all inputs", "To turn code into hardware"], answer: 0, feedback: "Functions support modularity, reuse and focused testing." },
      { prompt: "What is a list or array useful for?", options: ["Storing related values in an ordered collection", "Changing the monitor brightness only", "Connecting a printer to Wi-Fi", "Replacing every variable"], answer: 0, feedback: "Collections group related values so code can process them systematically." },
    ],
    exitQuiz: [
      { prompt: "Which is a useful boundary test for a function that totals a list?", options: ["An empty list", "Only a very large title", "A different wallpaper", "A disconnected speaker"], answer: 0, feedback: "An empty collection can reveal assumptions about initial values and iteration." },
      { prompt: "A function returns a value. What does that value represent?", options: ["The result produced by the function for its inputs", "The colour of the code editor", "The computer's serial number", "The number of screens"], answer: 0, feedback: "A return value communicates a computation result to the caller." },
    ],
  }),
  lesson({
    classLevel: "SS3", week: 3, title: "Advanced Programming II: Object-Oriented Programming",
    outcome: "Model a small problem with classes and objects and explain encapsulation without overcomplicating the design.",
    objectives: ["Distinguish a class from an object.", "Identify state and behaviour in a simple model.", "Explain how encapsulation supports clear responsibilities."],
    successCriteria: ["I can represent a real-world entity with appropriate attributes and methods.", "I can test object behaviour with different states."],
    competencies: ["Abstraction", "Program design", "Problem solving"],
    equipment: ["Board or paper", "Optional: a language that supports classes"],
    intro: "A library tracks books and loans. What information belongs to a book, and what actions should the system support?",
    teachingPoints: [
      { heading: "Classes and objects", detail: "A class describes a kind of object; an object is one instance with particular state. A Book class might describe title and availability; one object represents one book." },
      { heading: "State and behaviour", detail: "Attributes represent state and methods represent behaviour. Methods should keep valid changes together, such as a checked-out book not being loaned twice." },
      { heading: "Encapsulation", detail: "Encapsulation groups related data and operations and limits unsafe direct changes. It is a design tool, not a requirement to model everything as an object." },
    ],
    activity: { heading: "Model a library book", instructions: ["Choose attributes for a Book object and actions such as borrow and return.", "Define what should happen if a learner tries to borrow an already-loaned book.", "Write a small test table showing the book's state before and after each action."] },
    starterQuiz: [
      { prompt: "In object-oriented programming, what is a class?", options: ["A description or blueprint for objects", "A single printed report", "A network cable", "A database backup"], answer: 0, feedback: "A class defines a structure and behaviour from which objects can be created." },
      { prompt: "Which is an example of an object's state for a library book?", options: ["Whether it is available", "The colour of the programmer's chair", "A power socket", "A website domain"], answer: 0, feedback: "State is the data describing an object's current condition." },
    ],
    exitQuiz: [
      { prompt: "Why should a borrow method check availability?", options: ["To preserve a valid state and prevent conflicting loans", "To make every book disappear", "To replace all attributes", "To change the computer's operating system"], answer: 0, feedback: "Methods can enforce rules that keep an object in a valid state." },
      { prompt: "What is an object?", options: ["A particular instance created from a class", "A kind of loop only", "A programming language keyword in every language", "A computer network"], answer: 0, feedback: "Objects are instances with their own data and behaviour." },
    ],
  }),
  lesson({
    classLevel: "SS3", week: 4, title: "Software Development Life Cycle",
    outcome: "Use an iterative development cycle to plan, build, test and improve a software solution for a defined user need.",
    objectives: ["Describe requirements, design, implementation, testing, deployment and maintenance.", "Compare iterative and sequential approaches at a high level.", "Use user feedback and test evidence to prioritize improvements."],
    successCriteria: ["I can connect a requirement to a test case.", "I can explain why maintenance continues after deployment."],
    competencies: ["Project planning", "Collaboration", "Quality assurance"],
    equipment: ["Paper or board", "Optional: a sample school app scenario"],
    intro: "A school asks for a system to reserve shared computer-lab time. What questions must be answered before anyone starts coding?",
    teachingPoints: [
      { heading: "Understand and design", detail: "Requirements describe user needs and constraints. Design sketches data, workflows and interfaces before implementation." },
      { heading: "Build and test", detail: "Implementation turns a design into a working system. Tests check expected behaviour, including invalid and boundary cases. A waterfall plan sequences phases; agile approaches deliver and review work iteratively." },
      { heading: "Release and maintain", detail: "Deployment makes a version available. Maintenance fixes issues, adapts to changes and protects the system. Iterative methods use feedback in repeated cycles." },
    ],
    activity: { heading: "Plan a lab-booking prototype", instructions: ["Write three user requirements and one constraint, such as limited devices.", "Create a simple screen sketch and a test for each requirement.", "Prioritize one improvement after a pretend user test and explain why."] },
    starterQuiz: [
      { prompt: "What is a requirement?", options: ["A statement of a user need or system constraint", "A decorative animation", "A completed backup only", "A programming error"], answer: 0, feedback: "Requirements describe what the system needs to do or constraints it must meet." },
      { prompt: "Why test software before release?", options: ["To find whether it behaves as expected", "To guarantee it will never need updates", "To remove the need for users", "To change its domain name"], answer: 0, feedback: "Testing provides evidence about behaviour and helps detect defects." },
    ],
    exitQuiz: [
      { prompt: "A user test reveals that learners cannot find the booking button. What is a sensible next step?", options: ["Use the feedback to revise the design and test again", "Ignore every user", "Delete the requirements", "Publish passwords"], answer: 0, feedback: "Iterative development uses feedback to improve a solution." },
      { prompt: "Why does software need maintenance after deployment?", options: ["Needs, devices, risks and defects can change over time", "Deployment ends all responsibility", "Users never report issues", "Software cannot be updated"], answer: 0, feedback: "Maintenance keeps software useful, secure and reliable as conditions change." },
    ],
  }),
  lesson({
    classLevel: "SS3", week: 6, title: "Networking II: IP Addressing and Protocols",
    outcome: "Explain the purpose of IP addresses and protocols and interpret a basic network communication scenario.",
    objectives: ["Describe an IP address as a network-layer identifier with context-dependent scope.", "Explain how protocols define communication rules.", "Distinguish a local network address from a public service address at a basic level."],
    successCriteria: ["I can describe how addressing helps data reach a destination.", "I can explain why a device needs more than an address to communicate securely."],
    competencies: ["Network literacy", "Systems thinking", "Cybersecurity awareness"],
    equipment: ["Paper and envelopes for a packet-routing simulation", "Board or paper"],
    intro: "A message leaves a school computer and reaches a website. How does the network know where to send each piece of data?",
    teachingPoints: [
      { heading: "Addressing and subnets", detail: "IP addresses identify network interfaces or endpoints for routing. A subnet mask or prefix divides the network and host portions of an address. Addresses can be private or public, assigned dynamically or configured." },
      { heading: "Packets and protocols", detail: "Data is carried in packets. Protocols define formats and rules so systems can communicate; DNS helps resolve names, while transport protocols support delivery. Routers use network information to forward packets." },
      { heading: "Security and limits", detail: "An address does not prove identity or make data private. Secure communication also needs appropriate authentication, encryption and safe configuration." },
    ],
    activity: { heading: "Simulate packet routing", instructions: ["Assign each group a fictional network address and route card.", "Break a short message into numbered paper packets and pass them through a router role.", "Discuss what can go wrong if a packet is lost, misdirected or read by an unauthorized person."] },
    starterQuiz: [
      { prompt: "What is a main purpose of an IP address?", options: ["Help identify a network endpoint for routing", "Encrypt every file automatically", "Name a spreadsheet function", "Power a router"], answer: 0, feedback: "IP addressing helps networks route packets toward the intended destination." },
      { prompt: "What does a communication protocol provide?", options: ["Rules and formats for exchanging data", "A guarantee that all content is true", "A physical monitor", "A backup power supply"], answer: 0, feedback: "Protocols define how systems format and exchange messages." },
    ],
    exitQuiz: [
      { prompt: "Does knowing a device's IP address prove who is using it?", options: ["No; an address alone does not prove identity", "Yes, always", "Only if the screen is large", "Yes, and it encrypts all data"], answer: 0, feedback: "Addresses support routing; authentication is a separate concern." },
      { prompt: "What is DNS commonly used for?", options: ["Resolving domain names to network addresses", "Formatting a spreadsheet", "Cooling a processor", "Creating a password automatically"], answer: 0, feedback: "DNS helps map names to records used to locate services." },
    ],
  }),
  lesson({
    classLevel: "SS3", week: 8, title: "Cloud Computing and Virtualisation",
    outcome: "Compare local computing with cloud services and explain how virtualisation supports shared computing resources.",
    objectives: ["Describe cloud computing as on-demand network access to shared resources.", "Distinguish SaaS, PaaS and IaaS at an introductory level.", "Evaluate cloud use against connectivity, privacy, cost and resilience needs."],
    successCriteria: ["I can identify what a provider manages and what a user remains responsible for.", "I can recommend an offline or cloud approach using stated constraints."],
    competencies: ["Cloud literacy", "Risk assessment", "Decision making"],
    equipment: ["Scenario cards", "Board or paper", "No internet required"],
    intro: "A class wants to work on one shared document. What changes when the file is stored on a provider's servers rather than only on one laptop?",
    teachingPoints: [
      { heading: "Cloud services", detail: "Cloud computing provides shared computing resources over a network. Common service models include software as a service, platform as a service and infrastructure as a service." },
      { heading: "Virtualisation", detail: "Virtualisation allows one physical machine to host separate virtual environments. It can improve utilization but still depends on physical hardware and management." },
      { heading: "Trade-offs and responsibility", detail: "Cloud services may support collaboration and scaling, but need connectivity and careful account, privacy, backup and cost choices. Providers and users share responsibilities." },
    ],
    activity: { heading: "Choose a storage approach", instructions: ["Compare a shared cloud document with a local offline copy for a class project.", "Consider connectivity, collaboration, access control, backup and recurring cost.", "Recommend a primary approach and a contingency for a network outage."] },
    starterQuiz: [
      { prompt: "Which statement best describes cloud computing?", options: ["On-demand access to shared computing resources over a network", "Any file saved on a desktop", "A type of computer screen", "A system that has no physical data centres"], answer: 0, feedback: "Cloud services use provider-managed, network-accessible resources; physical infrastructure still exists." },
      { prompt: "What does virtualisation allow?", options: ["Separate virtual environments to share physical computing resources", "A laptop to run without hardware", "Every cloud service to be free", "A password to become a network"], answer: 0, feedback: "Virtualisation abstracts resources so multiple environments can use one physical host." },
    ],
    exitQuiz: [
      { prompt: "A school has unreliable internet. What is a sensible cloud-work plan?", options: ["Plan offline access or backups and sync when connectivity returns", "Assume every service works without a network", "Remove all local copies without testing", "Share one account password publicly"], answer: 0, feedback: "Plan for connectivity limits and preserve safe access to work." },
      { prompt: "Who remains responsible for choosing strong account access and safe sharing settings?", options: ["The user/organization, even when a provider hosts the service", "Only the router", "Nobody", "The computer monitor"], answer: 0, feedback: "Cloud use involves shared responsibility; users still manage access and data choices." },
    ],
  }),
  lesson({
    classLevel: "SS3", week: 9, title: "Internet of Things Applications",
    outcome: "Model an IoT system and evaluate its benefits, privacy, security and reliability in a Nigerian context.",
    objectives: ["Identify sensors, connectivity, processing and actions in an IoT system.", "Trace data from a device to a user or service.", "Recommend proportionate privacy and security safeguards."],
    successCriteria: ["I can draw a data flow for a connected device.", "I can identify a failure or misuse risk and suggest a safeguard."],
    competencies: ["Systems thinking", "Data privacy", "Ethical innovation"],
    equipment: ["Paper or board", "Optional: safe examples such as a phone step counter or sensor diagram"],
    intro: "A water tank sensor sends a level alert to a caretaker. What does the sensor measure, where does the data go, and what could happen if the alert is wrong?",
    teachingPoints: [
      { heading: "IoT components", detail: "An IoT system may include a sensor or actuator, embedded processing, a network connection, a service and a user interface." },
      { heading: "Data flow and action", detail: "Sensors measure conditions; software processes readings and may trigger an alert or action. Data quality, latency and connectivity affect reliability." },
      { heading: "Privacy and security", detail: "Connected devices can expose location, routines or operational data. Use unique credentials, updates, minimal collection and safe network configuration." },
    ],
    activity: { heading: "Design a water-tank alert", instructions: ["Draw sensor → controller → network/service → caretaker, labeling the data at each step.", "Identify one failure mode such as low power, lost connection or a faulty sensor.", "Propose a fallback and one security/privacy safeguard."] },
    starterQuiz: [
      { prompt: "What does a sensor do in an IoT system?", options: ["Measures a condition and produces data", "Always makes the final decision", "Stores every password", "Replaces the network"], answer: 0, feedback: "Sensors measure conditions such as temperature, motion or water level." },
      { prompt: "Which sequence best describes a connected sensor system?", options: ["Measure → communicate/process → inform or act", "Print → erase → unplug", "Display → type → paint", "Delete → guess → publish"], answer: 0, feedback: "IoT systems collect measurements, process or communicate them, then may trigger an action." },
    ],
    exitQuiz: [
      { prompt: "A sensor alert is used to make an important decision. What should the designer consider?", options: ["Validate readings and plan for failure or lost connectivity", "Assume sensors never fail", "Collect unrelated personal data", "Remove every manual fallback"], answer: 0, feedback: "Reliability requires validation, monitoring and a fallback plan." },
      { prompt: "Which is a sensible safeguard for a connected device?", options: ["Change default credentials and apply trusted updates", "Keep factory passwords public", "Disable all access controls", "Connect it to any unknown network"], answer: 0, feedback: "Unique credentials and updates reduce common device risks." },
    ],
  }),
  lesson({
    classLevel: "SS3", week: 10, title: "Data Protection and Backup Systems",
    outcome: "Apply data-minimisation, access-control and backup principles to protect information and support recovery.",
    objectives: ["Identify confidentiality, integrity and availability needs in a scenario.", "Choose a backup plan with appropriate copies and recovery checks.", "Explain why personal data should be collected and shared carefully."],
    successCriteria: ["I can match a safeguard to a risk.", "I can describe how to test that a backup can be restored."],
    competencies: ["Data protection", "Cyber resilience", "Ethical responsibility"],
    equipment: ["Scenario cards", "Board or paper", "No personal learner records"],
    intro: "A school laptop containing project files is lost just before an assessment. Which safeguards could reduce harm and help the class continue?",
    teachingPoints: [
      { heading: "Protect information", detail: "Collect only information needed for a clear purpose, limit access, use strong authentication and share through approved channels. Handle personal data according to applicable rules and school policy." },
      { heading: "Backup and recovery", detail: "A backup is a separate recoverable copy; redundancy keeps additional components or copies available if one fails. Keep appropriate versions and locations, protect backup access and test restoration rather than assuming a copy works." },
      { heading: "Resilience planning", detail: "Plan for accidental deletion, device failure, theft and service outage. A recovery plan identifies priorities, responsible people and safe steps to restore work." },
    ],
    activity: { heading: "Create a class-project recovery plan", instructions: ["List the essential project files and who needs access.", "Choose a primary location and a separate backup; explain how access is protected.", "Write a restore test and decide what to do if the main device is unavailable."] },
    starterQuiz: [
      { prompt: "Why should a backup be separate from the only device holding the original?", options: ["One failure should not destroy both copies", "It makes the original unnecessary", "It guarantees every file is correct", "It removes the need for access control"], answer: 0, feedback: "Separate copies reduce the chance that one incident affects every version." },
      { prompt: "What does data minimisation mean?", options: ["Collect only data needed for a defined purpose", "Store every detail forever", "Share information with everyone", "Delete all useful records immediately"], answer: 0, feedback: "Data minimisation limits collection to what is necessary." },
    ],
    exitQuiz: [
      { prompt: "How can a team know whether its backup process works?", options: ["Test restoring a copy using a safe procedure", "Look at the backup icon only", "Assume a successful upload proves recovery", "Delete the original first"], answer: 0, feedback: "A restore test checks that data can actually be recovered." },
      { prompt: "Which safeguard best limits who can view a private class record?", options: ["Role-appropriate access controls", "A public link with no limits", "A shared password on a noticeboard", "Renaming the file only"], answer: 0, feedback: "Access controls restrict information to authorized users." },
    ],
  }),
];

export function getDigitalTechnologyLesson(classLevel: string, weekNumber: number, term: string) {
  if (term !== "First Term") return undefined;
  return [...digitalTechnologiesJSS1Term1, ...digitalTechnologiesJSS23Term1, ...digitalTechnologiesSSTerm1]
    .find((item) => item.classLevel === classLevel && item.week === weekNumber);
}
