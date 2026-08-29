const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');

function showLoginError(message) { loginError.textContent = message; loginError.classList.add('show'); }
function clearLoginError() { loginError.textContent = ''; loginError.classList.remove('show'); }

if (Auth.isAuthenticated()) window.location.replace('dashboard.html');

loginForm?.addEventListener('submit', async event => {
  event.preventDefault(); clearLoginError();
  const button = loginForm.querySelector('[type="submit"]');
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  if (!email || !password) return showLoginError('Please enter your email and password.');
  button.disabled = true; button.textContent = 'Signing in...';
  try { await Auth.login(email, password); window.location.assign('dashboard.html'); }
  catch (error) { showLoginError(error.message || 'Unable to sign in. Please try again.'); }
  finally { button.disabled = false; button.textContent = 'Login'; }
});
