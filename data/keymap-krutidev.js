// Minimal Kruti Dev-like keymap for demonstration.
// Extend this mapping as needed. Left side: ASCII key pressed; right side: Hindi output.
// Note: Actual Kruti Dev layout is extensive; add more entries per your practice needs.

window.KRUTIDEV_KEYMAP = {
  // Letters (basic placeholders; update with your exact Kruti Dev mapping)
  "a": "ा", "A": "आ",
  "b": "ब", "B": "भ",
  "c": "च", "C": "छ",
  "d": "द", "D": "ध",
  "e": "े", "E": "ै",
  "f": "फ", "F": "फ़्",
  "g": "ग", "G": "घ",
  "h": "ह", "H": "ः",
  "i": "ि", "I": "ई",
  "j": "ज", "J": "झ",
  "k": "क", "K": "ख",
  "l": "ल", "L": "ळ",
  "m": "म", "M": "ँ",
  "n": "न", "N": "ण",
  "o": "ो", "O": "ौ",
  "p": "प", "P": "फ",
  "q": "क़", "Q": "ख़",
  "r": "र", "R": "ऱ",
  "s": "स", "S": "श",
  "t": "त", "T": "थ",
  "u": "ु", "U": "ऊ",
  "v": "व", "V": "ॉ",
  "w": "़", "W": "ग़",
  "x": "क्ष", "X": "त्र",
  "y": "य", "Y": "य़",
  "z": "ज़", "Z": "झ़",

  // Digits
  "0": "०", "1": "१", "2": "२", "3": "३", "4": "४",
  "5": "५", "6": "६", "7": "७", "8": "८", "9": "९",

  // Space and punctuation
  " ": " ",
  ",": ",", ".": ".", "/": "/", "?": "?",
  ";": ";", ":": ":", "'": "'", "\"": "\"",
  "[": "[", "]": "]", "{": "{", "}": "}",
  "-": "-", "_": "_", "=": "=", "+": "+",
};

// Optional: Shift-level mappings for symbols/numbers. Extend to match your exact layout.
window.KRUTIDEV_KEYMAP_SHIFT = {
  "!": "१", "@": "२", "#": "३", "$": "४", "%": "५", "^": "६", "&": "७", "*": "८", "(": "९", ")": "०",
  "_": "_", "+": "+", "~": "~",
};

// Keycap shifted symbols for building legends (QWERTY en-US)
window.KRUTIDEV_SHIFTED_FROM = {
  "1": "!", "2": "@", "3": "#", "4": "$", "5": "%", "6": "^", "7": "&", "8": "*", "9": "(", "0": ")",
  "-": "_", "=": "+", "[": "{", "]": "}", "\\": "|", ";": ":", "'": "\"", ",": "<", ".": ">", "/": "?",
  "`": "~",
};

// QWERTY layout rows for virtual keyboard rendering
// Full-size rows with labels for special keys
window.KRUTIDEV_QWERTY_ROWS = [
  { label: "row1", keys: ["`","1","2","3","4","5","6","7","8","9","0","-","=","Backspace"] },
  { label: "row2", keys: ["Tab","q","w","e","r","t","y","u","i","o","p","[","]","\\"] },
  { label: "row3", keys: ["Caps","a","s","d","f","g","h","j","k","l",";","'","Enter"] },
  { label: "row4", keys: ["Shift","z","x","c","v","b","n","m",",",".","/","Shift"] },
  { label: "row5", keys: ["Ctrl","Win","Alt","Space","Alt","Win","Menu","Ctrl"] },
];


