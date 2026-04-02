import readline from 'readline';
import fs from 'node:fs';
const SAVE_FILE = './savegame.json';

// --------------------- Игровой персонаж --------------------------------

const player = {
    name: "Hero",
    hp: 100,
    maxHp: 100,
    damage: 15,
    armor: 5,
    level: 1,
    exp: 0,
    nextLevelExp: 50,
    inventory: [],
    skills: [
        { name: "Сильный Удар", extraDamage: 20, cd: 0 },
        { name: "Щит Веры", heal: 30, cd: 0 }
    ]
};

// -----------------------------------------------------------------------

// --------------------- Существа ----------------------------------------

const monsterTypes = [
    { name: "Слизь", hp: 40, damage: 10, exp: 20 },
    { name: "Скелет", hp: 60, damage: 15, exp: 40 },
    { name: "Орк", hp: 100, damage: 20, exp: 70 }
];

// -----------------------------------------------------------------------

// --------------------- Боссы -------------------------------------------

const bosses = [
    { name: "Дракон", hp: 300, damage: 30, skill: "Огненное дыхание (-50 HP)", special: (p) => p.hp -= 50 },
    { name: "Лич", hp: 200, damage: 25, skill: "Вампиризм (лечит себя)", special: (b) => b.hp += 40 },
    { name: "Титан", hp: 400, damage: 20, skill: "Оглушение (пропуск хода)", special: () => console.log("Вы оглушены!") }
]

// -----------------------------------------------------------------------

// --------------------- Параметры ввода данных --------------------------


const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function saveGame() {
    try {
        fs.writeFileSync(SAVE_FILE, JSON.stringify(player, null, 2));
        console.log("\n💾 Игра успешно сохранена!");
    } catch (err) {
        console.log("\n❌ Ошибка при сохранении:", err.message);
    }
}

function loadGame() {
    if (fs.existsSync(SAVE_FILE)) {
        try {
            const data = fs.readFileSync(SAVE_FILE, 'utf8');
            const loadedPlayer = JSON.parse(data);
            // Обновляем объект player данными из файла
            Object.assign(player, loadedPlayer);
            console.log(`\n✅ Загружено сохранение: ${player.name} (Ур. ${player.level})`);
        } catch (err) {
            console.log("\n❌ Файл сохранения поврежден.");
        }
    } else {
        console.log("\n🆕 Файл сохранения не найден, начата новая игра.");
    }
}

// -----------------------------------------------------------------------

// --------------------- Игровой цикл (логика) ---------------------------

//__________________________Главное меню__________________________________
function mainMenu() {
    console.log(`\n=== ГЛАВНОЕ МЕНЮ (Ур. ${player.level})===`);
    console.log("1. Отправиться в подземелье");
    console.log("2. Бросить вызов боссу");
    console.log("3. Инвентарь и статы");
    console.log("4. Сохранить игру");
    console.log("5. Загрузить игру");
    console.log("6. Выйти из игры");

    rl.question('Выберите путь: ', (choice) => {
        if (choice === '1') startDungeon();
        else if (choice === '2') chooseBoss();
        else if (choice === '3') showStats();
        else if (choice === '4') {saveGame();mainMenu();}
        else if (choice === '5') {loadGame();mainMenu();}
        else if (choice === '6') rl.close();
        else mainMenu();
    });
}
// ________________________________________________________________________

//__________________________Система прокачки_______________________________
function checkLevelUp() {
    console.clear();
    if (player.exp >= player.nextLevelExp) {
        player.level++;
        player.exp -= player.nextLevelExp;
        player.nextLevelExp *= 1.5;
        console.log(`\n🎉 Уровень повышен! Теперь вы ${player.level} уровня!`);


        rl.question('Что прокачать? (1) +30 HP (2) +5 damage (3) +2 armor: ', (stat) => {
            if (stat === '1') { player.maxHp += 30; player.hp = player.maxHp }
            else if (stat === '2') player.damage += 5;
            else if (stat === '3') player.armor += 2;
            mainMenu();
        });
    } else {
        mainMenu();
    }
}
// _______________________________________________________________________

//__________________________Подземелье____________________________________

function startDungeon() {
    // Выбираем случайного монстра
    const enemy = { ...monsterTypes[Math.floor(Math.random() * monsterTypes.length)] };
    console.clear();
    console.log(`⚔️ Вы вошли в темную залу и встретили: ${enemy.name}!`);

    function fight() {
        console.log(`\n=== БОЙ: ${enemy.name} ===`);
        console.log(`❤️ Ваше HP: ${player.hp}/${player.maxHp} | 👾 ${enemy.name} HP: ${enemy.hp}`);
        console.log(`🌀 КД навыков: [${player.skills[0].name}: ${player.skills[0].cd}] [${player.skills[1].name}: ${player.skills[1].cd}]`);
        
        rl.question('\nДействия: (1) Атака (2) Навык (3) Побег: ', (act) => {
            let playerTurnDone = false;

            if (act === '1') {
                // ОБЫЧНАЯ АТАКА
                const dmg = player.damage;
                enemy.hp -= dmg;
                console.log(`\n💥 Вы ударили ${enemy.name} на ${dmg} урона!`);
                playerTurnDone = true;
            } 
            else if (act === '2') {
                // МЕНЮ НАВЫКОВ
                console.log(`\nВыберите навык:\n1. ${player.skills[0].name} (Урон +${player.skills[0].extraDamage}, КД: 3)\n2. ${player.skills[1].name} (Лечение +${player.skills[1].heal}, КД: 5)`);
                
                rl.question('Ваш выбор: ', (skillChoice) => {
                    const skill = player.skills[skillChoice - 1];
                    
                    if (!skill) {
                        console.log("❌ Такого навыка нет!");
                        return fight();
                    }

                    if (skill.cd > 0) {
                        console.log(`\n⏳ Навык "${skill.name}" еще не готов! (Осталось: ${skill.cd} х.)`);
                        return fight(); // Возврат к выбору без потери хода
                    }

                    // Применение навыка
                    if (skillChoice === '1') {
                        const totalDmg = player.damage + skill.extraDamage;
                        enemy.hp -= totalDmg;
                        console.log(`\n🔥 ${skill.name}! Вы нанесли ${totalDmg} урона!`);
                        skill.cd = 3; // Устанавливаем КД
                    } else {
                        player.hp = Math.min(player.maxHp, player.hp + skill.heal);
                        console.log(`\n✨ ${skill.name}! Вы восстановили ${skill.heal} HP!`);
                        skill.cd = 5;
                    }
                    
                    // После применения навыка — завершаем ход игрока и идем к удару монстра
                    afterPlayerMove(); 
                });
                return; // Выходим из текущей итерации, так как навык ждет ввода
            } 
            else if (act === '3') {
                console.log('\n🏃 Вы позорно бежали...');
                return mainMenu();
            }

            if (playerTurnDone) afterPlayerMove();
        });
    }

    // Логика после того, как игрок нажал "Атака" или "Навык"
    function afterPlayerMove() {
        // Уменьшаем КД всех навыков в конце хода (но не ниже 0)
        player.skills.forEach(s => { if (s.cd > 0) s.cd--; });

        // Проверка смерти монстра
        if (enemy.hp <= 0) {
            console.log(`\n🏆 Победа! ${enemy.name} повержен!`);
            console.log(`📈 Получено опыта: ${enemy.exp}`);
            player.exp += enemy.exp;
            
            rl.question('\nИдти глубже? (1 - Да, 2 - Вернуться в город): ', (ans) => {
                if (ans === '1') startDungeon();
                else checkLevelUp();
            });
            return;
        }

        // Ход монстра
        const monsterDmg = Math.max(0, enemy.damage - player.armor);
        player.hp -= monsterDmg;
        console.log(`\n👹 ${enemy.name} атакует! Вы получили ${monsterDmg} урона (Защита: ${player.armor})`);

        // Проверка смерти игрока
        if (player.hp <= 0) {
            console.log("\n💀 ВЫ ПОГИБЛИ. Тьма поглотила вашу душу...");
            process.exit();
        }

        fight(); // Следующий круг боя
    }

    fight();
}
//________________________________________________________________________


//__________________________Статистика____________________________________

function showStats() {
    console.clear();
    console.log(`\n--- Статистика --- 
    Уровень: ${player.level}
    Урон: ${player.damage}
    Защита: ${player.armor}
    Опыт: ${player.exp}/${Math.floor(player.nextLevelExp)}
    Инвентарь: ${player.inventory.length > 0 ? player.inventory.join(', ') : 'Пусто'}`);
    mainMenu();
}
//________________________________________________________________________

//__________________________Битва с Боссом________________________________

function chooseBoss() {
    console.clear();
    console.log("\n--- ВЫБОР БОССА ---");
    bosses.forEach((b, i) => console.log(`${i + 1}. ${b.name} (${b.skill})`));
    rl.question('Ваш выбор: ', (i) => {
        const boss = bosses[i - 1];
        if (boss) console.log(`Битва с ${boss.name} началась! (Логика боя аналогична подземелью)`);
        mainMenu();
    });
}
//________________________________________________________________________
// -----------------------------------------------------------------------

console.log("📜 СЮЖЕТ: Вы последний выживший страж королевства. Ваша цель — одолеть древних боссов.");
loadGame();
mainMenu();