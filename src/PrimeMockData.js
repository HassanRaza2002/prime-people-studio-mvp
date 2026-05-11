import primeMockData from "../Assets/Mock Data/prime-mock-data.json" with { type: "json" };

const mockImageFolder = "./Assets/Mock Data/Images";

const employeeImageFiles = [
  "Abu Bakar SIddique.JPG",
  "Adil Arif Mahmud.jpeg",
  "Adil Qureshi.png",
  "Agha.JPG",
  "Andrew Montelibano.jpg",
  "Arnol Dean.jpg",
  "Ashar.png",
  "Asif Ali.jpeg",
  "Ayyan Muzaffar.jpeg",
  "Christelyn Ticala.jpg",
  "Farrouq Butt.jpg",
  "Hassan Zia.png",
  "Jan Gilbert Vidal.jpeg",
  "Kevin Lumbaca.jpg",
  "Kris.jpeg",
  "Marlon Concepcion.png",
  "Muhammad Danish Zafar.png",
  "Muhammad Faizan Amin.jpeg",
  "MURTAZA FAISAL PAL.jpeg",
  "Saad Khatri.jpeg",
  "Tallat.png",
  "Taqdees.JPG",
  "Usama Maud.png",
  "Usman Muhammad Anwar.jpeg",
];

const imageFileByBaseName = new Map(
  employeeImageFiles.map((fileName) => [normalizeFileBase(fileName), fileName])
);

export const company = primeMockData.company;
export const clients = primeMockData.clients;
export const companyValues = primeMockData.companyValues;
export const defaultCopy = primeMockData.defaultCopy;
export const rawPrimeMockData = primeMockData;

export const employees = primeMockData.employees.map(normalizeEmployee);
export const employeesById = new Map(employees.map((employee) => [employee.id, employee]));

export const automationMoments = generateAutomationMoments();
export const manualMoments = primeMockData.moments
  .filter((moment) => ["event", "client_feedback"].includes(moment.type))
  .map(normalizeMoment);
export const mockMoments = sortMoments(dedupeMoments([...automationMoments, ...manualMoments]));
export const summaryCards = buildSummaryCards(mockMoments);

export const welcomeKitEmployees = primeMockData.welcomeKits.map(normalizeWelcomeKit);
export const welcomeKitAssets = buildWelcomeKitAssets(primeMockData.assetLibrary);
export const defaultWelcomeCaption = primeMockData.defaultCopy.linkedinNewRoleCaption;

export const creationEmployees = employees;

export function resolveEmployeeImage(imageFileBaseName = "") {
  const key = normalizeFileBase(imageFileBaseName);
  const exactFile = imageFileByBaseName.get(key);
  if (exactFile) return `${mockImageFolder}/${encodePathSegment(exactFile)}`;

  const relaxedFile = employeeImageFiles.find((fileName) => {
    const fileKey = normalizeFileBase(fileName);
    return fileKey.includes(key) || key.includes(fileKey);
  });
  if (relaxedFile) return `${mockImageFolder}/${encodePathSegment(relaxedFile)}`;

  return "./Assets/Dummy Employee Image.JPG";
}

export function getEmployeeById(employeeId) {
  return employeesById.get(employeeId) || null;
}

function normalizeEmployee(employee) {
  const client = primeMockData.clients.find((item) => item.id === employee.clientId);
  return {
    ...employee,
    name: employee.fullName,
    fullName: employee.fullName,
    firstName: employee.firstName || firstNameFrom(employee.fullName),
    oldDesignation: employee.previousDesignation || "Previous Role",
    previousDesignation: employee.previousDesignation || "",
    newDesignation: employee.designation,
    client,
    clientName: client?.type || client?.name || "Prime System Solutions",
    clientTeam: client?.name || employee.department || "Prime",
    email: employee.workEmail,
    workEmail: employee.workEmail,
    image: resolveEmployeeImage(employee.imageFileBaseName),
    employeeImage: resolveEmployeeImage(employee.imageFileBaseName),
    feedback: `${employee.firstName || firstNameFrom(employee.fullName)} brings ownership, consistency, and care to every client interaction.`,
  };
}

function normalizeMoment(moment) {
  const employee = getEmployeeById(moment.employeeId);
  const typeLabel = momentTypeLabel(moment.type);
  return {
    ...moment,
    icon: momentIcon(moment.type),
    title: momentTitle(moment, employee),
    type: typeLabel,
    employee,
    employeeName: employee?.fullName || "",
    designation: employee?.designation || "",
    department: employee?.department || "",
    clientTeam: employee?.clientTeam || "",
    oldDesignation: employee?.previousDesignation || "",
    newDesignation: employee?.designation || "",
    imagePath: employee?.image || "",
    rawDueDate: moment.dueDate,
    date: formatDate(moment.dueDate),
    dueDate: relativeDueDate(moment.dueDate, moment.eventDetails?.time),
    status: moment.status,
    action: moment.primaryAction || "Preview",
    templateType: normalizeTemplateType(moment.templateType),
    feedback: moment.feedbackText || employee?.feedback || "",
    clientName: moment.clientName || employee?.clientName || "Prime System Solutions",
    reminder: moment.reminderNote,
  };
}

function generateAutomationMoments() {
  return [
    ...generateBirthdayMoments(),
    ...generateNewJoinerMoments(),
    ...generatePromotionMoments(),
  ].map(normalizeMoment);
}

function dedupeMoments(moments) {
  const seen = new Set();
  return moments.filter((moment) => {
    const key = `${moment.employeeId || moment.id}:${moment.templateType}:${moment.rawDueDate}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function generateBirthdayMoments() {
  return employees
    .map((employee) => {
      const nextBirthday = nextDateForMonthDay(employee.birthday);
      return { employee, nextBirthday, daysUntil: daysBetween(today(), nextBirthday) };
    })
    .filter(({ daysUntil }) => daysUntil >= 0 && daysUntil <= 30)
    .map(({ employee, nextBirthday, daysUntil }) => ({
      id: `auto-birthday-${employee.id}`,
      type: "birthday",
      title: `${employee.fullName}'s Birthday`,
      employeeId: employee.id,
      dueDate: dateToIso(nextBirthday),
      status: daysUntil <= 7 ? "Ready" : "Draft Ready",
      templateType: "birthday",
      primaryAction: "Preview Bundle",
      internalMessage: `Hi team, ${employee.firstName}'s birthday is coming up. Please join us in wishing ${pronoun(employee)} a wonderful birthday and celebrating together.`,
      outlookSubject: `Happy Birthday, ${employee.firstName}!`,
      outlookBody: `Hi ${employee.firstName},\n\nWishing you a very happy birthday from all of us at Prime System Solutions. We hope you have a wonderful day filled with joy and celebration.\n\nBest,\nPrime HR`,
      reminderNote: "Order birthday cake / prepare celebration",
    }));
}

function generateNewJoinerMoments() {
  return employees
    .filter((employee) => employee.status === "New Joiner" || Math.abs(daysBetween(today(), parseIsoDate(employee.joiningDate))) <= 14)
    .map((employee) => ({
      id: `auto-new-joiner-${employee.id}`,
      type: "new_joiner",
      title: `${employee.fullName} joined`,
      employeeId: employee.id,
      dueDate: employee.joiningDate,
      status: employee.image ? "Kit Ready" : "Missing Photo",
      templateType: "onboarding",
      primaryAction: "Complete Kit",
      internalMessage: `Please welcome ${employee.fullName} to Prime System Solutions. We are excited to have ${employee.firstName} join the ${employee.department} team.`,
      outlookSubject: `Welcome to Prime, ${employee.firstName}!`,
      outlookBody: `Hi ${employee.firstName},\n\nWelcome to Prime System Solutions. We are excited to have you with us and look forward to seeing your impact in the ${employee.department} team.\n\nBest,\nPrime HR`,
      reminderNote: "Share welcome kit and onboarding resources",
    }));
}

function generatePromotionMoments() {
  return employees
    .filter((employee) => employee.status === "Promoted" || Boolean(employee.previousDesignation))
    .map((employee) => ({
      id: `auto-promotion-${employee.id}`,
      type: "promotion",
      title: `${employee.fullName} Promotion`,
      employeeId: employee.id,
      dueDate: dateToIso(today()),
      status: "Ready",
      templateType: "employee_promotion",
      primaryAction: "Download Post",
      internalMessage: `Hi team, please join us in congratulating ${employee.fullName} on the promotion to ${employee.designation}.`,
      outlookSubject: `Promotion Announcement: ${employee.fullName}`,
      outlookBody: `Hi team,\n\nPlease join us in congratulating ${employee.fullName} on the promotion to ${employee.designation}. This is a well-deserved recognition of consistent ownership and impact.\n\nBest,\nPrime HR`,
      reminderNote: "Review promotion details before posting",
    }));
}

function generateWelcomeKitMoments() {
  return primeMockData.welcomeKits.map((kit) => {
    const employee = getEmployeeById(kit.employeeId);
    return {
      id: `auto-welcome-kit-${kit.id}`,
      type: "new_joiner",
      title: `${employee?.fullName || "New joiner"} starter kit`,
      employeeId: kit.employeeId,
      dueDate: employee?.joiningDate || dateToIso(today()),
      status: kit.status,
      templateType: "welcome_kit",
      primaryAction: welcomeKitAction(kit.status),
      internalMessage: `Please prepare and share ${employee?.firstName || "the new joiner"}'s Prime welcome kit.`,
      outlookSubject: `Welcome kit ready: ${employee?.fullName || "New joiner"}`,
      outlookBody: `Hi ${employee?.firstName || "there"},\n\nYour Prime starter kit is ready, including your email signature, profile photo, LinkedIn banner, and onboarding resources.\n\nBest,\nPrime HR`,
      reminderNote: "Share welcome kit link with employee",
    };
  });
}

function normalizeWelcomeKit(kit) {
  const employee = getEmployeeById(kit.employeeId) || employees[0];
  return {
    ...kit,
    ...employee,
    id: kit.id,
    employeeId: kit.employeeId,
    name: employee.fullName,
    firstName: employee.firstName,
    designation: employee.designation,
    clientTeam: employee.clientTeam,
    email: employee.workEmail,
    phone: employee.phone,
    employeeImage: employee.image,
    status: kit.status,
    assetsReady: kit.assetsReady,
    assetsTotal: kit.assetsTotal,
    action: welcomeKitAction(kit.status),
    welcomeMessage: kit.welcomeMessage,
  };
}

function buildWelcomeKitAssets(assetLibrary) {
  const assets = Object.fromEntries(
    assetLibrary.items.map((item) => [item.id, {
      id: item.id,
      label: item.label,
      type: item.type,
      path: resolveWelcomeAssetPath(assetLibrary.welcomeKitAssetsFolder, item),
    }])
  );

  return {
    linkedInBannerDark: assets.linkedin_banner_dark,
    linkedInBannerLight: assets.linkedin_banner_light,
    hiringGif: assets.hiring_gif,
    onboardingVideo: assets.onboarding_video,
  };
}

function resolveWelcomeAssetPath(folder, item) {
  const knownFiles = {
    linkedin_banner_dark: "LI Banner Dark.png",
    linkedin_banner_light: "LI Banner Light.png",
    onboarding_video: "Onboarding Video.mp4",
    hiring_gif: "Hiring GIf.mp4",
  };
  return `./${folder}/${encodePathSegment(knownFiles[item.id] || item.fileBaseName)}`;
}

function buildSummaryCards(moments) {
  const birthdays = moments.filter((moment) => moment.templateType === "birthday").length;
  const joiners = moments.filter((moment) => ["onboarding", "welcome-kit"].includes(moment.templateType)).length;
  const recognition = moments.filter((moment) => moment.templateType === "client-feedback").length;
  const events = moments.filter((moment) => moment.templateType === "pulse-day").length;

  return [
    { label: "Birthdays Coming Up", value: String(birthdays), note: "This week", tone: "birthday", icon: "cake" },
    { label: "New Joiners", value: String(joiners), note: "Kits and posts", tone: "joiner", icon: "user-plus" },
    { label: "Recognition Pending", value: String(recognition), note: "Needs review", tone: "recognition", icon: "message-star" },
    { label: "Events This Week", value: String(events), note: "Pulse Day", tone: "event", icon: "calendar-event" },
  ];
}

function sortMoments(moments) {
  return moments.sort((a, b) => {
    const dateA = parseIsoDate(a.rawDueDate);
    const dateB = parseIsoDate(b.rawDueDate);
    return dateA - dateB;
  });
}

function momentTypeLabel(type) {
  const labels = {
    birthday: "Birthday",
    new_joiner: "New Joiner",
    event: "Company Event",
    promotion: "Promotion",
    client_feedback: "Client Feedback Recognition",
  };
  return labels[type] || "Moment";
}

function momentIcon(type) {
  const icons = {
    birthday: "cake",
    new_joiner: "user-plus",
    event: "calendar-event",
    promotion: "arrow-up",
    client_feedback: "message-star",
  };
  return icons[type] || "calendar-event";
}

function momentTitle(moment, employee) {
  if (moment.type === "birthday" && employee) return employee.fullName;
  if (moment.type === "promotion" && employee) return employee.fullName;
  if (moment.type === "client_feedback" && employee) return employee.fullName;
  if (moment.type === "new_joiner" && employee) return employee.fullName;
  return moment.title;
}

function normalizeTemplateType(templateType) {
  const templateTypes = {
    pulse_day: "pulse-day",
    employee_promotion: "promotion",
    client_feedback: "client-feedback",
    welcome_kit: "welcome-kit",
  };
  return templateTypes[templateType] || templateType;
}

function welcomeKitAction(status) {
  if (status === "Ready") return "Preview Kit";
  if (status === "Missing Photo") return "Complete Kit";
  if (status === "Sent") return "View Kit";
  return "Send Kit Link";
}

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${value}T12:00:00`));
}

function relativeDueDate(value, fallback = "") {
  if (!value) return fallback;
  const today = new Date("2026-05-11T12:00:00");
  const due = new Date(`${value}T12:00:00`);
  const diffDays = Math.round((due - today) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays > 1 && diffDays <= 7) return `In ${diffDays} days`;
  if (diffDays < 0 && diffDays >= -7) return `${Math.abs(diffDays)} days ago`;
  return fallback || formatDate(value);
}

function today() {
  return new Date("2026-05-11T12:00:00");
}

function parseIsoDate(value) {
  if (!value || typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date("2099-01-01T12:00:00");
  return new Date(`${value}T12:00:00`);
}

function nextDateForMonthDay(value) {
  const source = parseIsoDate(value);
  const current = today();
  let next = new Date(current.getFullYear(), source.getMonth(), source.getDate(), 12);
  if (next < current) next = new Date(current.getFullYear() + 1, source.getMonth(), source.getDate(), 12);
  return next;
}

function daysBetween(start, end) {
  return Math.round((end - start) / 86400000);
}

function dateToIso(date) {
  return date.toISOString().slice(0, 10);
}

function pronoun(employee) {
  return ["hassan", "usama", "kris", "ashar", "jan gilbert", "arnol", "asif", "adil", "farrouq", "ayyan", "usman", "faizan", "murtaza", "marlon", "danish", "saad", "kevin", "andrew", "agha", "abu bakar"].some((name) =>
    employee.firstName.toLowerCase().includes(name)
  )
    ? "him"
    : "her";
}

function firstNameFrom(name = "") {
  return name.trim().split(/\s+/)[0] || name;
}

function normalizeFileBase(value = "") {
  return value
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function encodePathSegment(fileName) {
  return fileName.split("/").map((part) => encodeURIComponent(part)).join("/");
}
