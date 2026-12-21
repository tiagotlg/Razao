// Aplica o tema salvo ANTES do Angular carregar, para a tela não "piscar" escura para quem escolheu o claro.
if (localStorage.getItem('razao.theme') === 'light') document.documentElement.classList.remove('app-dark');
