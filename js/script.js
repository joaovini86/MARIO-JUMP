// ======================================================================
// 🔥 CONFIGURAÇÃO DO FIREBASE
// ======================================================================

// Configurações do projeto Firebase (geradas automaticamente no console)
const firebaseConfig = {
    apiKey: "AIzaSyAav5dm6UhxBqM5hgVM-G6s7w73vdc1w54",
    authDomain: "meu-jogo-mario.firebaseapp.com",
    projectId: "meu-jogo-mario",
    storageBucket: "meu-jogo-mario.firebasestorage.app",
    messagingSenderId: "275338997851",
    appId: "1:275338997851:web:94dd3c88e6c9cddb6e4f7e"
};

// Inicializa o Firebase e o Firestore (banco de dados)
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();


// ======================================================================
// 🎮 SELEÇÃO DOS ELEMENTOS DA TELA
// ======================================================================

// Seleciona os elementos principais do jogo
const mario = document.querySelector('.mario');
const pipe = document.querySelector('.pipe');
const scoreElement = document.querySelector('.score span');
const gameOverScreen = document.querySelector('.game-over-screen');
const finalScoreElement = document.querySelector('.final-score');
const startScreen = document.querySelector('.start-screen');
const scoreList = document.querySelector('#scoreList');
const currentPlayerNameElement = document.querySelector('#currentPlayerName');
const playerCountElement = document.querySelector('#playerCount'); // Mostra o número total de jogadores

// Botões de controle
const startButton = document.querySelector('.start-button');
const restartButton = document.querySelector('.restart-button');
const changeNameButton = document.querySelector('.change-name-button');
const playerNameInput = document.querySelector('#playerName');


// ======================================================================
// 🌍 VARIÁVEIS GLOBAIS DO JOGO
// ======================================================================

let score = 0;             // Pontuação atual
let canScore = true;       // Controla se pode marcar ponto
let gameLoop;              // Armazena o intervalo principal do jogo
let playerName = "Anônimo"; // Nome padrão do jogador


// ======================================================================
// 💾 FUNÇÕES RELACIONADAS AO FIREBASE
// ======================================================================

// Salva a pontuação de um jogador no banco de dados Firestore
const saveScore = (name, finalScore) => {
    if (finalScore <= 0) return; // Evita salvar pontuações zero

    db.collection("scores").add({
        name: name,
        score: finalScore,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    })
        .then(() => loadScores()) // Atualiza o ranking após salvar
        .catch((error) => console.error("Erro ao salvar pontuação: ", error));
};


// ======================================================================
// 🏆 LÓGICA DE RANKING (CARREGAR E EXIBIR)
// ======================================================================

const loadScores = async () => {
    scoreList.innerHTML = '<li>Carregando ranking...</li>';

    const snapshot = await db.collection("scores").get();

    if (snapshot.empty) {
        scoreList.innerHTML = '<li>Ninguém jogou ainda.</li>';
        playerCountElement.textContent = '0';
        return;
    }

    // 1️⃣ Pega a maior pontuação de cada jogador
    const highScores = new Map();
    snapshot.forEach(doc => {
        const { name, score } = doc.data();
        const currentHighScore = highScores.get(name) || 0;
        if (score > currentHighScore) highScores.set(name, score);
    });

    // 2️⃣ Atualiza o total de jogadores únicos
    playerCountElement.textContent = highScores.size;

    // 3️⃣ Ordena os jogadores por pontuação e mostra apenas os 10 melhores
    const sortedScores = Array.from(highScores.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

    // 4️⃣ Exibe o ranking na tela
    scoreList.innerHTML = '';
    sortedScores.forEach(([name, score]) => {
        const li = document.createElement('li');
        li.innerHTML = `<span>${name}</span> <strong>${score}</strong>`;
        scoreList.appendChild(li);
    });
};


// ======================================================================
// 🕹️ FUNÇÕES PRINCIPAIS DO JOGO
// ======================================================================

// Faz o Mario pular (ativa a animação CSS)
const jump = () => {
    if (!mario.classList.contains('jump')) {
        mario.classList.add('jump');
        setTimeout(() => mario.classList.remove('jump'), 500);
    }
};

// Atualiza a pontuação
const updateScore = () => {
    score++;
    scoreElement.textContent = score;
};

// Encerra o jogo quando ocorre colisão
const stopGame = (pipePosition, marioPosition) => {
    clearInterval(gameLoop); // Para o loop principal

    // Congela a posição dos elementos
    pipe.style.animation = 'none';
    pipe.style.left = `${pipePosition}px`;
    mario.style.animation = 'none';
    mario.style.bottom = `${marioPosition}px`;

    // Mostra a imagem de "Game Over"
    mario.src = "./images/game-over.png";
    mario.style.width = '75px';
    mario.style.marginLeft = '50px';

    // Exibe a pontuação final e salva no ranking
    finalScoreElement.textContent = score;
    gameOverScreen.classList.remove('hidden');
    saveScore(playerName, score);
};

// Reinicia o jogo
const resetGame = () => {
    gameOverScreen.classList.add('hidden');
    startScreen.classList.add('hidden');
    score = 0;
    scoreElement.textContent = score;
    canScore = true;

    // Restaura o Mario e o cano para o início
    mario.src = "./images/mario.gif";
    mario.style.width = '150px';
    mario.style.marginLeft = '0';
    mario.style.bottom = '0';
    mario.style.animation = '';
    pipe.style.left = '';
    pipe.style.animation = 'pipe-animation 2s infinite linear';

    // Loop principal do jogo
    gameLoop = setInterval(() => {
        const pipePosition = pipe.offsetLeft;
        const marioPosition = +window.getComputedStyle(mario).bottom.replace('px', '');

        // Verifica colisão
        if (pipePosition <= 120 && pipePosition > 0 && marioPosition < 92) {
            stopGame(pipePosition, marioPosition);
        }

        // Aumenta pontuação ao passar pelo cano
        if (pipePosition < 0 && canScore) {
            updateScore();
            canScore = false;
        }

        // Permite pontuar novamente após passar o cano
        if (pipePosition > 120) {
            canScore = true;
        }
    }, 10);

    // Ativa o pulo com a tecla
    document.addEventListener('keydown', jump);
};


// ======================================================================
// 🎛️ EVENT LISTENERS (BOTÕES E AÇÕES)
// ======================================================================

// Inicia o jogo com o nome digitado
startButton.addEventListener('click', () => {
    const name = playerNameInput.value.trim();

    if (name) {
        playerName = name;
        currentPlayerNameElement.textContent = playerName;
        resetGame();
    } else {
        alert("Por favor, digite seu nome!");
    }
});

// Reinicia o jogo após o "Game Over"
restartButton.addEventListener('click', resetGame);

// Permite trocar de jogador
changeNameButton.addEventListener('click', () => {
    gameOverScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    playerNameInput.value = "";
    playerNameInput.focus();
});

// Carrega o ranking assim que a página é aberta
window.addEventListener('load', loadScores);
