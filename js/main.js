const hamBtn = document.getElementById('ham-btn');
const navBar = document.getElementById('nav-bar');

hamBtn.addEventListener('click', () => {
    const open = hamBtn.classList.toggle('show');
    navBar.classList.toggle('show', open);
    hamBtn.setAttribute('aria-expanded', open);
    console.log('nav classes:', navBar.className);
});