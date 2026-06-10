// ============================================
//  script.js — Calculator Logic
//  Horizon TechX Frontend Internship Task 2
// ============================================


// ── 1. STATE VARIABLES ──
// These variables remember what is happening in the calculator

let expr     = '';       // The current expression typed by user (e.g. "12+5")
let justCalc = false;    // Was the last action a calculation (= pressed)?
let history  = [];       // Array to store past calculations
let mode     = 'standard'; // Current mode: 'standard' or 'scientific'
let histOpen = false;    // Is the history panel open or closed?


// ── 2. GET ELEMENTS FROM HTML ──
// We grab the display elements once so we can reuse them

const screenEl = document.getElementById('screen');  // The big number on screen
const exprEl   = document.getElementById('expr');    // The small expression above it


// ============================================
//  3. UPDATE DISPLAY
//  Called every time the screen needs to refresh
// ============================================
function updateDisplay(val) {
  // Show '0' if value is empty
  screenEl.textContent = val || '0';

  // Auto-shrink font size if number is too long
  const length = String(val).length;
  if (length > 14) {
    screenEl.className = 'display-main tiny';
  } else if (length > 9) {
    screenEl.className = 'display-main shrink';
  } else {
    screenEl.className = 'display-main';
  }
}


// ============================================
//  4. APPEND CHARACTER
//  Called when a button is pressed (number or operator)
// ============================================
function appendChar(ch) {
  const operators = ['+', '−', '×', '÷', '^', '%'];

  // If we just finished a calculation:
  if (justCalc) {
    // If user types a number → start fresh
    // If user types an operator → continue from the result
    if (!operators.includes(ch)) {
      expr = '';
    }
    justCalc = false;
  }

  // If expression is just '0' and user types a digit → replace it
  if (expr === '0' && /\d/.test(ch)) {
    expr = ch;
  } else {
    expr += ch;   // Otherwise append the character
  }

  // Update both the expression line and main screen
  exprEl.textContent = expr;
  updateDisplay(expr);

  // Small fade animation to show screen updated
  screenEl.style.opacity = '0.7';
  requestAnimationFrame(() => {
    screenEl.style.transition = 'opacity 0.1s';
    screenEl.style.opacity = '1';
  });
}


// ============================================
//  5. ALL CLEAR (AC Button)
//  Resets everything to zero
// ============================================
function allClear() {
  expr     = '';
  justCalc = false;
  exprEl.textContent  = '';
  updateDisplay('0');
}


// ============================================
//  6. DELETE LAST DIGIT (⌫ Button)
//  Removes the last character typed
// ============================================
function deleteLast() {
  // If just calculated, AC instead
  if (justCalc) {
    allClear();
    return;
  }

  // Remove last character from expression
  expr = expr.slice(0, -1);
  exprEl.textContent = expr;
  updateDisplay(expr || '0');
}


// ============================================
//  7. CALCULATE (= Button)
//  Evaluates the full expression and shows result
// ============================================
function calculate() {
  if (!expr) return;  // Do nothing if empty

  const original = expr;  // Save original for history display

  try {
    // ── Step 1: Replace display symbols with JavaScript operators ──
    let evalString = expr
      .replace(/×/g, '*')           // × → *
      .replace(/÷/g, '/')           // ÷ → /
      .replace(/−/g, '-')           // − → -
      .replace(/π/g, String(Math.PI))   // π → 3.14159...
      .replace(/e(?!\d)/g, String(Math.E)); // e → 2.71828...

    // ── Step 2: Handle percentage ──
    // "50% of 200" → (50/100)*200
    evalString = evalString.replace(
      /(\d+\.?\d*)\s*%\s*(\d+\.?\d*)/g,
      '($1/100)*$2'
    );
    // "50%" alone → (50/100)
    evalString = evalString.replace(/(\d+\.?\d*)%/g, '($1/100)');

    // ── Step 3: Handle power (^) ──
    evalString = evalString.replace(/\^/g, '**');

    // ── Step 4: Safely evaluate the math expression ──
    // Function() is safer than eval()
    const result = Function('"use strict"; return (' + evalString + ')')();

    // ── Step 5: Check for invalid results ──
    if (!isFinite(result)) throw new Error('Math Error');

    // ── Step 6: Round to avoid floating point issues (e.g. 0.1+0.2) ──
    const display = parseFloat(result.toFixed(10)).toString();

    // ── Step 7: Save to history ──
    history.unshift({ expr: original, result: display });
    if (history.length > 20) history.pop();  // Keep only last 20
    renderHistory();

    // ── Step 8: Update the screen ──
    exprEl.textContent = original + ' =';
    updateDisplay(display);
    expr     = display;   // New starting point for next calculation
    justCalc = true;

    // Flash the result in purple
    flashResult();

  } catch (error) {
    // If expression is invalid, show Error
    updateDisplay('Error');
    exprEl.textContent = original;
    expr     = '';
    justCalc = true;
  }
}

// Purple flash animation when result appears
function flashResult() {
  screenEl.style.color = '#7c6af5';
  setTimeout(() => {
    screenEl.style.color = '';
  }, 400);
}


// ============================================
//  8. SCIENTIFIC OPERATIONS
//  Called by sin, cos, tan, log, ln, √, x² buttons
// ============================================
function sciOp(fn) {
  const num = parseFloat(expr);

  // Can't do math on empty or invalid input
  if (isNaN(num)) return;

  let result;
  const label = fn + '(' + num + ')';  // For display and history

  // Perform the selected operation
  if (fn === 'sin')  result = Math.sin(num * Math.PI / 180);  // Degrees → Radians
  if (fn === 'cos')  result = Math.cos(num * Math.PI / 180);
  if (fn === 'tan')  result = Math.tan(num * Math.PI / 180);
  if (fn === 'log')  result = Math.log10(num);   // Log base 10
  if (fn === 'ln')   result = Math.log(num);     // Natural log
  if (fn === 'sqrt') result = Math.sqrt(num);    // Square root
  if (fn === 'sqr')  result = num * num;         // Square (x²)

  // Handle invalid results (e.g. sqrt of negative)
  if (!isFinite(result)) {
    updateDisplay('Error');
    return;
  }

  const display = parseFloat(result.toFixed(10)).toString();

  // Save to history
  history.unshift({ expr: label, result: display });
  if (history.length > 20) history.pop();
  renderHistory();

  // Update screen
  exprEl.textContent = label + ' =';
  updateDisplay(display);
  expr     = display;
  justCalc = true;
  flashResult();
}


// ============================================
//  9. MODE TOGGLE (Standard ↔ Scientific)
// ============================================
function setMode(m) {
  mode = m;

  // Update which tab looks active
  document.getElementById('tab-std').classList.toggle('active', m === 'standard');
  document.getElementById('tab-sci').classList.toggle('active', m === 'scientific');

  // Show or hide the scientific buttons row
  document.getElementById('sciGrid').style.display = (m === 'scientific') ? 'grid' : 'none';
}


// ============================================
//  10. HISTORY FUNCTIONS
// ============================================

// Show / hide the history panel
function toggleHistory() {
  histOpen = !histOpen;
  document.getElementById('histPanel').classList.toggle('open', histOpen);
}

// Clear all history entries
function clearHistory() {
  history = [];
  renderHistory();
}

// Re-draw the history list in the panel
function renderHistory() {
  const list = document.getElementById('histList');

  if (!history.length) {
    list.innerHTML = '<div class="no-history">No history yet.</div>';
    return;
  }

  // Build HTML for each history entry
  list.innerHTML = history.map((item, index) =>
    `<div class="history-item" onclick="loadFromHistory(${index})">
       ${item.expr} = <span>${item.result}</span>
     </div>`
  ).join('');
}

// Click a history entry → load that result back into calculator
function loadFromHistory(index) {
  expr = history[index].result;
  exprEl.textContent = history[index].expr + ' =';
  updateDisplay(expr);
  justCalc = true;
}


// ============================================
//  11. RIPPLE CLICK EFFECT
//  Creates an expanding circle when a button is clicked
// ============================================
document.querySelectorAll('.btn').forEach(function(btn) {
  btn.addEventListener('click', function(e) {
    // Create ripple element
    const ripple = document.createElement('span');
    const size   = Math.max(btn.clientWidth, btn.clientHeight);
    const rect   = btn.getBoundingClientRect();

    // Position it where the user clicked
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top  - size / 2;

    ripple.className = 'ripple';
    ripple.style.cssText = `
      width:  ${size}px;
      height: ${size}px;
      left:   ${x}px;
      top:    ${y}px;
    `;

    btn.appendChild(ripple);

    // Remove it after animation finishes
    setTimeout(() => ripple.remove(), 400);
  });
});


// ============================================
//  12. KEYBOARD SUPPORT
//  Users can type on keyboard instead of clicking buttons
// ============================================
document.addEventListener('keydown', function(e) {
  // Ignore if Ctrl / Cmd / Alt shortcuts are held
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  const key = e.key;

  if (key >= '0' && key <= '9') appendChar(key);  // Number keys
  else if (key === '.')           appendChar('.');
  else if (key === '+')           appendChar('+');
  else if (key === '-')           appendChar('−');
  else if (key === '*')           appendChar('×');
  else if (key === '/') {
    e.preventDefault();           // Prevent browser quick-find
    appendChar('÷');
  }
  else if (key === '%')           appendChar('%');
  else if (key === '^')           appendChar('^');
  else if (key === 'Enter' || key === '=') calculate();
  else if (key === 'Backspace')   deleteLast();
  else if (key === 'Escape')      allClear();
});
