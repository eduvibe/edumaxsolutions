import type { DigitalTechnologyLesson } from "@/lib/platform/digital-technologies-ss-term1";

const lesson = (data: Omit<DigitalTechnologyLesson, "videoUrl" | "videoStatus">): DigitalTechnologyLesson => ({
  ...data,
  videoUrl: null,
  videoStatus: "awaiting-curation",
});

// JSS1 First Term lesson drafts aligned week-by-week to the supplied Nigerian
// Digital Technologies scheme. Assessment, revision and break weeks are not
// represented as standalone lessons.
export const digitalTechnologiesJSS1Term1: DigitalTechnologyLesson[] = [
  lesson({
    classLevel: "JSS1", week: 1, title: "Introduction to Digital Technology",
    outcome: "Explain digital technology in simple terms, identify familiar digital devices and describe how they help people in everyday life.",
    objectives: ["Define digital technology using a familiar example.", "Identify common digital devices at home, school and in the community.", "Explain at least two ways digital technology can be useful."],
    successCriteria: ["I can name a digital device and explain what information it handles.", "I can give a useful example without confusing a device with the task it helps perform."],
    competencies: ["Digital literacy", "Observation", "Communication"],
    equipment: ["Board or paper", "Optional: calculator, radio, phone, computer or POS terminal for observation"],
    intro: "Look around: where have you seen a phone, calculator, radio or computer being used? What job was the person using it to do?",
    teachingPoints: [
      { heading: "Meaning of digital technology", detail: "Digital technology is the use of electronic tools and systems to create, process, store or share information. Information may include words, numbers, pictures, sound or video. A digital device follows instructions to work with that information." },
      { heading: "Devices around us", detail: "Examples include phones, computers, digital cameras, calculators, ATMs and POS terminals. A device is the equipment; an activity such as sending a message or calculating a total is something the equipment helps a person do." },
      { heading: "Importance in modern life", detail: "Digital tools can help people communicate, learn, keep records, create work and complete tasks more quickly. They are useful when chosen for the right purpose and handled carefully; they do not replace good judgement or every face-to-face activity." },
    ],
    activity: { heading: "Digital device detective", instructions: ["List three digital devices you have seen at school, home or in your community; no one needs to bring a personal device.", "For each one, write what information it works with and one task it helps a person do.", "Choose one example and explain how it makes that task easier or more accurate."] },
    starterQuiz: [
      { prompt: "Which is a digital device?", options: ["A calculator", "A wooden ruler", "A paper notebook", "A chalkboard duster"], answer: 0, feedback: "A calculator is an electronic device that processes number information." },
      { prompt: "What does digital technology help people do?", options: ["Work with and share information using electronic tools", "Make every decision without people", "Turn all paper into food", "Work only when there is no electricity"], answer: 0, feedback: "Digital technology helps people create, process, store or share information." },
    ],
    exitQuiz: [
      { prompt: "A learner uses a computer to type an assignment. What is the computer in this example?", options: ["A digital device used to work with information", "The assignment itself", "A type of paper", "A person who marks the work"], answer: 0, feedback: "The computer is the electronic device; the assignment is information being created." },
      { prompt: "Which is a useful example of digital technology in the community?", options: ["A POS terminal helping a shop process a payment", "A stone used to hold a door", "A paper bag used for shopping", "A wooden bench in a classroom"], answer: 0, feedback: "A POS terminal is a digital device used in a payment process." },
    ],
  }),
  lesson({
    classLevel: "JSS1", week: 2, title: "Historical Development of Digital Devices",
    outcome: "Put selected calculating and computing tools in historical order and describe major changes from early tools to modern digital devices.",
    objectives: ["Identify the abacus and Napier's Bones as early calculating tools.", "Describe the broad generations of computers in the correct order.", "Explain one difference between analog and digital devices and name a modern digital trend."],
    successCriteria: ["I can place examples on a simple timeline.", "I can describe how computers changed in size, speed or accessibility without claiming every device works the same way."],
    competencies: ["Historical thinking", "Sequencing", "Digital literacy"],
    equipment: ["Board or paper", "Optional: drawings or picture cards of an abacus, Napier's Bones, early computer, desktop and smartphone"],
    intro: "Before electronic calculators, people still needed to count and solve problems. What tools might they have used, and what changed when electronic computers arrived?",
    teachingPoints: [
      { heading: "Early calculating tools", detail: "The abacus uses movable counters to support counting and arithmetic. Napier's Bones were numbered rods that helped people carry out multiplication and division. These tools supported human calculation; they were not electronic computers." },
      { heading: "Broad generations of computers", detail: "A common school description groups electronic computers by major hardware changes: first generation (vacuum tubes), second (transistors), third (integrated circuits), and fourth (microprocessors). Some accounts describe a fifth generation focused on areas such as artificial intelligence. These labels are broad summaries, not a perfect boundary between every machine." },
      { heading: "Analog, digital and modern trends", detail: "An analog device represents changing values continuously, such as a traditional liquid thermometer. A digital device represents information in distinct values, commonly using binary inside electronic circuits. Computing has moved into smaller personal devices and connected services; current trends include cloud computing, robotics and artificial intelligence." },
    ],
    activity: { heading: "Make a mini computing timeline", instructions: ["Arrange these examples from earlier to more recent: abacus, Napier's Bones, early electronic computer, personal computer, smartphone.", "Write one change people gained at each step, such as faster calculation, smaller size or wider access.", "Add one modern digital trend and describe a way it might be used responsibly." ] },
    starterQuiz: [
      { prompt: "Which tool used movable counters to help with arithmetic?", options: ["Abacus", "Router", "Printer", "Microphone"], answer: 0, feedback: "An abacus uses movable counters or beads to support counting and arithmetic." },
      { prompt: "Which technology is associated with the second generation in the common computer-generation sequence?", options: ["Transistors", "Vacuum tubes", "Microprocessors", "Abacus beads"], answer: 0, feedback: "The common sequence begins with vacuum tubes and then transistors." },
    ],
    exitQuiz: [
      { prompt: "Which statement best describes a digital device?", options: ["It represents information in distinct values, commonly binary internally", "It can only show information with a moving needle", "It never uses electronic circuits", "It must be larger than a room"], answer: 0, feedback: "Digital systems represent information in distinct values; modern devices are often small." },
      { prompt: "Which is an example of a modern digital trend?", options: ["Cloud computing", "Napier's Bones", "A counting stone", "A paper timetable"], answer: 0, feedback: "Cloud computing is a modern way to use computing resources over networks." },
    ],
  }),
  lesson({
    classLevel: "JSS1", week: 3, title: "Career Opportunities in Information Technology",
    outcome: "Describe different ICT career areas, recognise emerging digital careers and identify skills learners can begin building.",
    objectives: ["Name careers related to software, hardware, networking and data.", "Give examples of emerging careers such as AI, cybersecurity and robotics.", "Match useful skills to an ICT career task."],
    successCriteria: ["I can explain that ICT teams need different roles, not only programmers.", "I can identify one skill I can practise now and one career area I want to explore."],
    competencies: ["Career awareness", "Collaboration", "Problem solving"],
    equipment: ["Career cards or board", "Paper and pencil"],
    intro: "A school wants to build a learning app, keep its computers working and protect student information. Would one person need to do every job?",
    teachingPoints: [
      { heading: "Software and hardware careers", detail: "Software developers help design and build programs. Hardware technicians install, inspect and repair equipment. Both roles require careful testing, clear records and attention to users' needs." },
      { heading: "Networks and data", detail: "Network technicians help devices communicate. Data workers organise, check and interpret information. Good data work includes protecting private information and explaining results clearly." },
      { heading: "Emerging digital careers and skills", detail: "Artificial intelligence specialists, cybersecurity workers and robotics technicians are examples of growing fields. Useful foundations include curiosity, reading instructions, mathematics, communication, teamwork, safe technology use and practising how to solve problems step by step." },
    ],
    activity: { heading: "ICT careers at work", instructions: ["Choose a scenario: a clinic needs a booking system, or a school needs a safe computer network.", "Assign suitable tasks to a software developer, hardware technician, network technician and data worker.", "Choose one role and list two skills a learner could begin practising in class." ] },
    starterQuiz: [
      { prompt: "Who is most likely to help build a computer program?", options: ["Software developer", "School bus driver", "Painter", "Tailor"], answer: 0, feedback: "Software developers design, create and test computer programs." },
      { prompt: "Which role focuses on helping computers communicate over a network?", options: ["Network technician", "Author", "Chef", "Carpenter"], answer: 0, feedback: "Network technicians work with connections and network equipment." },
    ],
    exitQuiz: [
      { prompt: "A class needs someone to check a set of survey results and explain what they show. Which area fits best?", options: ["Data work", "Painting a wall", "Driving a bus", "Sewing a uniform"], answer: 0, feedback: "Data workers organise and interpret information, then communicate findings." },
      { prompt: "Which is a useful skill for many ICT careers?", options: ["Solving problems carefully and explaining your steps", "Sharing private passwords", "Ignoring instructions", "Guessing without checking"], answer: 0, feedback: "Careful problem solving and communication are useful across ICT roles." },
    ],
  }),
  lesson({
    classLevel: "JSS1", week: 4, title: "Basic Computer Hardware Components I",
    outcome: "Explain hardware, sort common input and output devices, describe their functions and state simple safe maintenance practices.",
    objectives: ["Define computer hardware as the physical parts of a computer system.", "Classify familiar devices as input, output or both, with a reason.", "Describe safe ways to care for computer equipment."],
    successCriteria: ["I can explain how input and output relate to a computer task.", "I can name at least two safe maintenance practices."],
    competencies: ["Classification", "Practical digital literacy", "Safety awareness"],
    equipment: ["Board or paper", "Optional: keyboard, mouse, monitor, speaker, printer or microphone; do not dismantle devices"],
    intro: "When you type a name and see it appear on a screen, which parts let information enter the computer and which part shows the result?",
    teachingPoints: [
      { heading: "Hardware", detail: "Hardware means the physical components of a computer system that people can see or touch, such as a keyboard, monitor, system unit, mouse or printer. Hardware works with software and data to perform tasks." },
      { heading: "Input and output", detail: "Input devices send information or instructions to a computer. A keyboard and mouse are common input devices; a microphone captures sound. Output devices present results, such as a monitor showing text, speakers playing sound or a printer making a paper copy. A touchscreen can both show information and receive touch input." },
      { heading: "Simple maintenance", detail: "Keep equipment dry, clean and away from food or drinks; use clean, dry hands; handle plugs and cables gently; keep vents clear; and follow the teacher's instructions when switching equipment on or off. Do not open a computer or attempt electrical repairs." },
    ],
    activity: { heading: "Trace input to output", instructions: ["Choose a task such as typing a short word or recording a spoken answer.", "Identify the input device, the computer's action and the output device.", "Sort a set of devices into input, output or both and explain one safe care rule for each." ] },
    starterQuiz: [
      { prompt: "Which device is commonly used to enter letters into a computer?", options: ["Keyboard", "Monitor", "Speaker", "Projector screen"], answer: 0, feedback: "A keyboard is an input device used to enter text and commands." },
      { prompt: "Which is an output device?", options: ["Printer", "Mouse", "Keyboard", "Scanner glass cover"], answer: 0, feedback: "A printer presents computer output on paper." },
    ],
    exitQuiz: [
      { prompt: "Why can a touchscreen be described as both input and output?", options: ["It displays information and accepts touch instructions", "It stores every file forever", "It prints without paper", "It is not part of a computer system"], answer: 0, feedback: "A touchscreen displays output and receives input through touch." },
      { prompt: "What should a learner do if a computer cable looks damaged?", options: ["Tell the teacher and avoid using it", "Pull it hard to test it", "Open the plug and repair it", "Pour water on it"], answer: 0, feedback: "Report damaged equipment to a responsible adult; do not attempt electrical repairs." },
    ],
  }),
  lesson({
    classLevel: "JSS1", week: 6, title: "Basic Computer Hardware Components II: Storage Units",
    outcome: "Compare primary and secondary storage, identify common storage examples and use bit, byte, MB, GB and TB in simple size comparisons.",
    objectives: ["Distinguish working memory from long-term storage.", "Identify RAM, ROM, hard disk and flash drive as storage examples.", "Recall that a byte is eight bits and compare common storage units."],
    successCriteria: ["I can explain why work in RAM usually does not remain after power is off.", "I can put bit, byte, MB, GB and TB in increasing order for everyday comparison."],
    competencies: ["Information management", "Numeracy", "Digital literacy"],
    equipment: ["Board or paper", "Optional: clean, disconnected flash drive or storage-device pictures"],
    intro: "If a computer is switched off, why might an unsaved document disappear while a saved photograph remains?",
    teachingPoints: [
      { heading: "Primary storage", detail: "Primary storage is used directly by the computer while it works. RAM holds data and instructions currently in use; it is generally temporary, so its contents are lost when power is removed. ROM stores instructions needed for basic startup and is designed to retain them without normal power." },
      { heading: "Secondary storage", detail: "Secondary storage keeps files for later use. Examples include a hard disk or solid-state drive inside a computer and a removable flash drive. A storage device can fail or be lost, so important work may need a separate safe backup." },
      { heading: "Storage measurements", detail: "A bit is a single binary value, 0 or 1. A byte is eight bits. Kilobyte, megabyte (MB), gigabyte (GB) and terabyte (TB) are larger units; for everyday comparisons, a GB is larger than an MB and a TB is larger than a GB. Exact byte conversions can depend on whether decimal or binary conventions are used." },
    ],
    activity: { heading: "Choose storage for a school task", instructions: ["Sort RAM, ROM, an internal drive and a flash drive into working memory or longer-term storage.", "Arrange bit, byte, MB, GB and TB from smallest to largest.", "Discuss a safe way to keep a second copy of an important class assignment." ] },
    starterQuiz: [
      { prompt: "Which kind of memory usually holds the work a computer is using right now?", options: ["RAM", "Flash drive", "Printer paper", "Speaker"], answer: 0, feedback: "RAM holds data and instructions in use; it is generally temporary." },
      { prompt: "Which is commonly used to keep a file for later use?", options: ["A flash drive", "A monitor pixel", "A keyboard key", "A speaker cone"], answer: 0, feedback: "A flash drive is secondary storage for keeping files." },
    ],
    exitQuiz: [
      { prompt: "Which statement about RAM is generally correct?", options: ["It is working memory and its contents are usually lost when power is removed", "It is a printer that makes paper copies", "It is always a permanent backup", "It is a type of mouse"], answer: 0, feedback: "RAM is temporary working memory, not a substitute for saving files." },
      { prompt: "Which order goes from smaller to larger for these units?", options: ["bit, byte, MB, GB, TB", "TB, GB, MB, byte, bit", "byte, bit, TB, MB, GB", "MB, bit, GB, byte, TB"], answer: 0, feedback: "A bit is smaller than a byte; MB, GB and TB are progressively larger everyday units." },
    ],
  }),
  lesson({
    classLevel: "JSS1", week: 8, title: "Basic Software Concepts",
    outcome: "Explain software, distinguish system software from application software and describe the operating system's role.",
    objectives: ["Define software as programs or instructions used by a computer.", "Sort examples into system software and application software.", "Describe at least two functions of an operating system."],
    successCriteria: ["I can explain why hardware needs software instructions.", "I can classify an operating system, word processor and browser with reasons."],
    competencies: ["Classification", "Digital literacy", "Reasoning"],
    equipment: ["Board or paper", "Optional: screenshots or icons of an operating system, word processor and browser"],
    intro: "A computer has a keyboard and screen, but what tells it how to open a document or display a web page?",
    teachingPoints: [
      { heading: "Meaning of software", detail: "Software is a set of programs and instructions that tells a computer how to carry out tasks. Unlike hardware, software is not a physical part that you can touch." },
      { heading: "System and application software", detail: "System software helps operate and manage the computer. An operating system is an important example. Application software helps users do particular tasks: a word processor creates documents and a browser opens and displays web pages." },
      { heading: "Functions of an operating system", detail: "An operating system helps start and manage the computer, provides a way for a user to interact with it, organises files, runs applications and shares resources such as memory and connected devices. Different computers may use different operating systems." },
    ],
    activity: { heading: "Software sorting cards", instructions: ["Write operating system, word processor and browser on separate cards.", "Sort each as system software or application software and explain your choice.", "Describe what the operating system helps the user do when opening and saving a document." ] },
    starterQuiz: [
      { prompt: "What is software?", options: ["Programs and instructions used by a computer", "The plastic case around a computer", "A type of desk", "Only the computer's power cable"], answer: 0, feedback: "Software consists of instructions and programs that help a computer perform tasks." },
      { prompt: "Which is an example of application software?", options: ["A word processor", "A keyboard", "A monitor stand", "A power socket"], answer: 0, feedback: "A word processor is an application used to create and edit documents." },
    ],
    exitQuiz: [
      { prompt: "Which software helps manage files and run applications?", options: ["An operating system", "A mouse pad", "A printer tray", "A network cable"], answer: 0, feedback: "The operating system manages computer resources, files and applications." },
      { prompt: "How are hardware and software different?", options: ["Hardware is physical equipment; software is programs and instructions", "Hardware is always free; software is always a cable", "They are both paper documents", "Software can work only without hardware"], answer: 0, feedback: "Hardware is the equipment, while software provides instructions the computer uses." },
    ],
  }),
  lesson({
    classLevel: "JSS1", week: 9, title: "Computer Booting and Shutdown Processes",
    outcome: "Describe booting, follow a basic startup and shutdown sequence and demonstrate safe handling of computer devices.",
    objectives: ["Explain booting as the process of starting a computer and loading its operating system.", "Put basic startup and shutdown actions in a safe order.", "State safe handling practices for a shared computer."],
    successCriteria: ["I can explain why I should save work and use the normal shutdown option.", "I can follow the teacher's instructions without pulling cables or forcing the power off."],
    competencies: ["Procedural thinking", "Safety awareness", "Responsibility"],
    equipment: ["Board or paper", "Optional: teacher-operated computer for demonstration"],
    intro: "At the end of a lesson, why is it safer to close your work and shut down properly instead of simply pulling out the plug?",
    teachingPoints: [
      { heading: "What booting means", detail: "Booting is the process of starting a computer and preparing it for use. The computer performs basic checks and loads the operating system. The exact screens and steps vary by device." },
      { heading: "Basic startup and shutdown", detail: "For startup, check that the device is in a safe condition, use the power control as instructed and wait for it to finish starting. Before shutdown, save work, close applications and choose the operating system's normal shut-down command; wait until the device is off before handling it." },
      { heading: "Safe handling", detail: "Use dry hands, keep liquids away, carry portable devices carefully and do not force connectors. Never open equipment or touch exposed wiring. If a device, plug or cable seems damaged, stop and tell the teacher." },
    ],
    activity: { heading: "Put the steps in order", instructions: ["Arrange cards for a safe startup: check the area, follow the teacher's power instructions, wait for the system to load.", "Arrange shutdown cards: save work, close programs, select Shut down, wait until off.", "Explain one possible problem caused by forcing the power off while a file is being saved." ] },
    starterQuiz: [
      { prompt: "What does booting a computer mean?", options: ["Starting it and loading the operating system", "Printing every saved file", "Removing its keyboard", "Deleting its programs"], answer: 0, feedback: "Booting prepares a computer for use by starting it and loading its operating system." },
      { prompt: "What should you do before shutting down a computer?", options: ["Save your work", "Pull out every cable", "Pour water on the keyboard", "Open the system unit"], answer: 0, feedback: "Save your work before using the normal shutdown process." },
    ],
    exitQuiz: [
      { prompt: "Why should you use the normal shutdown option?", options: ["It lets the system close tasks safely", "It makes the monitor heavier", "It guarantees the computer never needs power", "It removes the need to save work"], answer: 0, feedback: "Normal shutdown gives the system a chance to close tasks and reduce the risk of losing work." },
      { prompt: "You notice a damaged cable on a classroom computer. What is the safest action?", options: ["Stop using it and tell the teacher", "Try to repair the wire yourself", "Keep pulling it until it works", "Cover it with a wet cloth"], answer: 0, feedback: "Do not handle damaged electrical equipment; report it to a responsible adult." },
    ],
  }),
  lesson({
    classLevel: "JSS1", week: 10, title: "MS Word: Introduction",
    outcome: "Create, edit and format a simple document in Microsoft Word or a similar word processor, then prepare it for printing when available.",
    objectives: ["Open a word-processing application and create a document.", "Type, edit, format text and insert a suitable picture when available.", "Save the document with a clear name and identify basic page setup and print choices."],
    successCriteria: ["I can make a short, readable document and correct a typing error.", "I can save my work in the location chosen by the teacher and explain why saving matters."],
    competencies: ["Digital creation", "Communication", "File management"],
    equipment: ["Computer with Microsoft Word or an available word processor (if available)", "Paper-and-pencil alternative for planning", "Optional: sample picture approved for classroom use"],
    intro: "Imagine you need to prepare a neat notice for a class activity. What information should it include, and how could a word processor help you present it clearly?",
    teachingPoints: [
      { heading: "Create and edit a document", detail: "A word processor is application software for creating text documents. Open the application using the teacher's instructions, start a blank document and type a short title and message. Use editing keys carefully to correct or add text." },
      { heading: "Format and add a picture", detail: "Formatting changes how text looks: for example, a title may be larger or bold. Keep styles consistent and easy to read. If the device and lesson allow it, insert an appropriate picture that you have permission to use and position it without hiding important text." },
      { heading: "Save, page setup and printing", detail: "Save early and save changes using a clear file name and the location your teacher specifies. Page setup may include paper size, orientation and margins. Use print preview where available; print only with permission and when a printer is available." },
    ],
    activity: { heading: "Create a class notice", instructions: ["Plan a short notice with a title, date, venue and two lines of information; do not include private phone numbers.", "Type it in a word processor if a computer is available, or draft the layout on paper first.", "Format the title, correct one deliberate spelling error, save with the teacher's chosen name and check the page before printing." ] },
    starterQuiz: [
      { prompt: "What is a word processor mainly used for?", options: ["Creating and editing text documents", "Repairing a broken power cable", "Measuring classroom temperature", "Connecting a chair to the internet"], answer: 0, feedback: "A word processor is application software for creating and editing documents." },
      { prompt: "Why should you save a document with a clear file name?", options: ["So you and your teacher can find the work later", "So the keyboard types faster", "So the file becomes a printer", "So the computer no longer needs power"], answer: 0, feedback: "A clear name and correct location make a saved document easier to find." },
    ],
    exitQuiz: [
      { prompt: "Which action changes the appearance of a document title?", options: ["Formatting the title, for example making it bold", "Unplugging the monitor", "Deleting the document", "Turning off the room lights"], answer: 0, feedback: "Formatting changes how text appears, such as size, style or emphasis." },
      { prompt: "What should you check before printing a class notice?", options: ["That the page is readable and printing is permitted", "That the document contains private passwords", "That the computer is unplugged", "That the title is hidden"], answer: 0, feedback: "Review the page and print only with permission and when printing is available." },
    ],
  }),
];
