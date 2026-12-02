const profile = {
  brand: "Eng.Dark",

  name: "Logachandran Hirukshanan",

  role: "Computer Engineering Undergraduate",

  university: "University of Ruhuna",

  degree: "BSc in Computer Engineering",

  tagline: "Exploring the Unknown. Engineering the Future.",

  introduction:
    "I am a Computer Engineering undergraduate at the University of Ruhuna, passionate about software development, AI/ML, cybersecurity, and game development. I enjoy building meaningful digital experiences, exploring emerging technologies, and continuously improving my engineering skills.",

  interests: [
    "Software Development",
    "Artificial Intelligence",
    "Cybersecurity",
    "Game Development"
  ],

  openToWork: true,
  get availabilityLabel() { return this.openToWork ? "Open to internships" : "Currently closed to internship inquiries"; },
  cvPath: null,

  social: {
    github: "https://github.com/Hirukshanan",
    linkedin: "https://www.linkedin.com/in/logachandran-hirukshanan-60107b321",
    email: "k.kirukshanan@gmail.com"
  }
};

export default profile;