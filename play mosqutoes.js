let player;
let mosquitoes = [];
let score = 0;
let lives = 3;
let gameState = "START"; // START, PLAY, LEVEL_UP, GAME_OVER, WIN
let currentLevel = 1;
let maxLives = 3;

// 拍子伸縮相關變數
let baseSwatterSize = 120; // 基礎拍子大小
let currentSwatterSize = 130; // 動態計算後的拍子大小
let shrinkPulse = 0; // 用於計算三角函數正弦波

// 揮拍後的殘影視覺效果
let clickX = 0;
let clickY = 0;
let clickTimer = 0;
let clickSize = 0; // 記錄點擊當下的拍子大小

function setup() {
  createCanvas(800, 600);
  initLevel(1);
}

function draw() {
  background(220, 240, 255); // 舒適的室內/戶外藍天背景
  
  // 繪製木地板/草地線
  fill(160, 210, 160);
  noStroke();
  rect(0, height - 120, width, 120);

  if (gameState === "START") {
    drawStartScreen();
  } else if (gameState === "PLAY") {
    playGame();
  } else if (gameState === "LEVEL_UP") {
    drawLevelUpScreen();
  } else if (gameState === "GAME_OVER") {
    drawGameOverScreen();
  } else if (gameState === "WIN") {
    drawWinScreen();
  }
}

// 3 個關卡與核心難度設計
function initLevel(level) {
  currentLevel = level;
  mosquitoes = [];
  
  let mosquitoCount = 6;
  let speedMin = 1.2;
  let speedMax = 3.0;

  if (level === 1) {
    // 第 1 關：初始設定，點擊範圍最廣
    mosquitoCount = 8;     
    baseSwatterSize = 130;  // 基礎範圍最廣
    maxLives = 3;
    lives = 3;
    speedMin = 1.2;
    speedMax = 3.0;
  } else if (level === 2) {
    // 第 2 關：1. 蚊子變多 2. 拍子範圍變小
    mosquitoCount = 18;     // 蚊子明顯變多
    baseSwatterSize = 110;   // 拍子範圍變小
    maxLives = 3;          // 血量維持
    lives = 3;
    speedMin = 2.2;        // 速度些許調整（變快）
    speedMax = 5.0;
  } else if (level === 3) {
    // 第 3 關：3. 蚊子更多 拍子範圍稍小一點 血量少 1 格
    mosquitoCount = 25;     // 蚊子極多
    baseSwatterSize = 90;  // 範圍稍小一點（比第一關160小，但比第二關75大）
    maxLives = 2;          // 最大血量少一格（總共2格）
    lives = 2;
    speedMin = 3.5;        // 速度再度調整，速度極快
    speedMax = 7.5;
  }

  // 生成最初的蚊子群
  for (let i = 0; i < mosquitoCount; i++) {
    mosquitoes.push(new Mosquito(speedMin, speedMax));
  }
  
  // 初始化或重置人類位置
  if (!player) {
    player = new Player();
  } else {
    player.x = width / 2;
    player.y = height - 160;
  }
}

function playGame() {
  // 處理拍子的動態「伸縮」效果 (利用 sin 波在 70% ~ 130% 之間縮放)
  shrinkPulse += 0.05; 
  currentSwatterSize = baseSwatterSize * (1 + sin(shrinkPulse) * 0.3);

  // 偵測鍵盤按住不放以流暢移動
  player.handleInput();
  player.update();
  player.display();

  // 更新與顯示所有蚊子
  for (let i = mosquitoes.length - 1; i >= 0; i--) {
    mosquitoes[i].update();
    mosquitoes[i].display();

    // 如果蚊子飛出螢幕左界，重置並從右邊重新出來（保持關卡內蚊子密度）
    if (mosquitoes[i].x < -30) {
      let speedMin = currentLevel === 1 ? 1.2 : currentLevel === 2 ? 2.2 : 3.5;
      let speedMax = currentLevel === 1 ? 3.0 : currentLevel === 2 ? 5.0 : 7.5;
      mosquitoes[i].reset(speedMin, speedMax);
    }
  }

  // 繪製滑鼠點擊揮拍後的紅圈範圍殘影
  if (clickTimer > 0) {
    noFill();
    stroke(255, 60, 60, clickTimer * 25);
    strokeWeight(4);
    ellipse(clickX, clickY, clickSize * 2);
    clickTimer--;
  }

  // 繪製遊戲 UI
  drawUI();

  // 關卡進度判定（調高目標分數，使每一關可以持續玩更久！）
  if (currentLevel === 1 && score >= 200) {
    gameState = "LEVEL_UP";
  } else if (currentLevel === 2 && score >= 500) {
    gameState = "LEVEL_UP";
  } else if (currentLevel === 3 && score >= 1000) {
    gameState = "WIN";
  }

  // 生命值歸零判定
  if (lives <= 0) {
    gameState = "GAME_OVER";
  }
}

// 依據滑鼠點擊當下的伸縮範圍，判斷命中（得分與扣生命）
function mousePressed() {
  if (gameState === "PLAY") {
    // 記錄點擊位置與點擊當下的拍子大小
    clickX = mouseX;
    clickY = mouseY;
    clickSize = currentSwatterSize;
    clickTimer = 10; 

    player.swat(); // 播放角色揮拍動畫

    let hitTarget = false;

    // 檢查點擊時，伸縮範圍內有沒有打到蚊子
    for (let i = mosquitoes.length - 1; i >= 0; i--) {
      let d = dist(mouseX, mouseY, mosquitoes[i].x, mosquitoes[i].y);
      
      if (d < clickSize) {
        mosquitoes.splice(i, 1); // 成功消滅蚊子
        score += 10;             // 分數片段增加
        hitTarget = true;
        
        // 立即補回一隻新蚊子，維持畫面熱鬧度
        let speedMin = currentLevel === 1 ? 1.2 : currentLevel === 2 ? 2.2 : 3.5;
        let speedMax = currentLevel === 1 ? 3.0 : currentLevel === 2 ? 5.0 : 7.5;
        mosquitoes.push(new Mosquito(speedMin, speedMax));
      }
    }

    // 片段生命判定：如果點擊範圍內「揮空（沒打到任何蚊子）」，則扣一格生命值
    if (!hitTarget) {
      lives--;
    }
  }
}

function keyPressed() {
  // Enter 鍵控制場景流轉
  if (keyCode === ENTER) {
    if (gameState === "START") {
      gameState = "PLAY";
    } else if (gameState === "LEVEL_UP") {
      initLevel(currentLevel + 1);
      gameState = "PLAY";
    } else if (gameState === "GAME_OVER" || gameState === "WIN") {
      score = 0;
      initLevel(1);
      gameState = "PLAY";
    }
  }
}

// --- 角色類別 (Player) ---
class Player {
  constructor() {
    this.x = width / 2;
    this.y = height - 160;
    this.speed = 6;
    this.isStanding = false;  // 平時坐著，移動或偶然會站立
    this.swatTimer = 0;
  }

  handleInput() {
    let isMoving = false;

    if (keyIsDown(LEFT_ARROW)) {
      this.x -= this.speed;
      isMoving = true;
    }
    if (keyIsDown(RIGHT_ARROW)) {
      this.x += this.speed;
      isMoving = true;
    }
    if (keyIsDown(UP_ARROW)) {
      this.y -= this.speed;
      isMoving = true;
    }
    if (keyIsDown(DOWN_ARROW)) {
      this.y += this.speed;
      isMoving = true;
    }

    // 姿勢切換設計：移動時必定呈現「站立姿態」
    if (isMoving) {
      this.isStanding = true;
    } else {
      // 靜止時：有 1% 機率突然「偶爾站立」一下；若站著，有 4% 機率坐回地上
      if (!this.isStanding && random(100) < 1) {
        this.isStanding = true;
      } else if (this.isStanding && random(100) < 4) {
        this.isStanding = false;
      }
    }
  }

  update() {
    // 限制人物在安全移動邊界內
    this.x = constrain(this.x, 60, width - 60);
    this.y = constrain(this.y, height - 300, height - 150);

    if (this.swatTimer > 0) this.swatTimer--;
  }

  swat() {
    this.swatTimer = 10;
  }

  display() {
    push();
    translate(this.x, this.y);
    stroke(0);
    strokeWeight(2);
    
    // 1. 人物造型設計
    fill(255, 120, 120); // 亮紅色上衣
    if (this.isStanding) {
      // 【站立造型】
      rect(-16, -50, 32, 55, 4);
      strokeWeight(4);
      line(-8, 5, -8, 30);
      line(8, 5, 8, 30);
    } else {
      // 【坐在地上的造型】
      rect(-24, -30, 48, 42, 10);
      noFill();
      strokeWeight(5);
      arc(-15, 12, 20, 15, 0, HALF_PI + 0.3);
      arc(15, 12, 20, 15, HALF_PI - 0.3, PI);
    }

    // 2. 頭部
    strokeWeight(2);
    fill(255, 220, 185); // 膚色
    let headY = this.isStanding ? -68 : -46;
    ellipse(0, headY, 34, 34);
    
    fill(0);
    ellipse(-6, headY - 2, 3, 3);
    ellipse(6, headY - 2, 3, 3);

    // 3. 電蚊拍（自動朝向滑鼠）
    let handX = 16;
    let handY = this.isStanding ? -35 : -15;
    let angle = atan2(mouseY - (this.y + handY), mouseX - (this.x + handX));
    
    push();
    translate(handX, handY);
    rotate(angle + (this.swatTimer > 0 ? HALF_PI : 0)); 
    
    stroke(100);
    strokeWeight(3);
    line(0, 0, 28, 0); // 拍柄
    
    fill(0, 180, 255, 160); // 藍色通電網
    ellipse(28, 0, 32, 24);
    pop();

    pop();
    
    // 在滑鼠位置顯示動態「伸縮」的藍色瞄準網框，提示目前可以打到的範圍
    noFill();
    stroke(0, 160, 255, 120);
    strokeWeight(1.5);
    ellipse(mouseX, mouseY, currentSwatterSize * 2);
    line(mouseX - 12, mouseY, mouseX + 12, mouseY);
    line(mouseX, mouseY - 12, mouseX, mouseY + 12);
  }
}

// --- 蚊子類別 (Mosquito) ---
class Mosquito {
  constructor(speedMin, speedMax) {
    this.reset(speedMin, speedMax);
  }

  reset(speedMin, speedMax) {
    this.x = width + random(30, 250);
    this.y = random(60, height - 160);
    this.speed = random(speedMin, speedMax);
    this.wobbleSpeed = random(0.06, 0.16);
    this.wobbleRange = random(2.0, 4.0);
    this.time = random(100);
  }

  update() {
    this.x -= this.speed;
    this.y += sin(this.time) * this.wobbleRange; // 蚊子不規則飛行曲線
    this.time += this.wobbleSpeed;
  }

  display() {
    push();
    translate(this.x, this.y);
    
    // 蚊子身體
    fill(50);
    noStroke();
    ellipse(0, 0, 15, 10);
    
    // 口器
    stroke(30);
    strokeWeight(1.5);
    line(-7, 1, -15, 3);

    // 拍動的半透明翅膀
    fill(255, 255, 255, 170);
    let wingH = sin(frameCount * 0.75) * 8;
    ellipse(-2, -6, 6, wingH);
    ellipse(3, -6, 6, wingH);
    
    pop();
  }
}

// --- UI 與介面繪製 ---
function drawUI() {
  fill(0);
  textSize(22);
  textAlign(LEFT, TOP);
  text("得分: " + score, 25, 25);
  text("關卡: " + currentLevel, 25, 55);
  
  textSize(14);
  fill(60);
  text("當前拍子半徑 (可伸縮): " + floor(currentSwatterSize) + " px", 25, 90);

  // 愛心血量條
  textAlign(RIGHT, TOP);
  let heartStr = "";
  for (let i = 0; i < lives; i++) heartStr += "❤️ ";
  for (let i = lives; i < maxLives; i++) heartStr += "🖤 ";
  textSize(22);
  text("生命值: " + heartStr, width - 25, 25);
  
  // 底部說明
  textAlign(CENTER, BOTTOM);
  textSize(14);
  fill(50);
  text("【操作說明】方向鍵 [ ↑ ↓ ← → ] 移動角色 ｜ [ 滑鼠點擊 ] 揮拍打蚊子 (看準伸縮網最大時點擊！揮空會扣血！)", width / 2, height - 15);
}

function drawStartScreen() {
  background(220, 240, 255);
  textAlign(CENTER, CENTER);
  fill(0);
  textSize(36);
  text("夏日大作戰：伸縮電蚊拍", width / 2, height / 2 - 90);
  
  textSize(17);
  fill(70);
  text("【全新機制：伸縮拍子】\n1. 你的捕蚊網範圍會「自動伸縮放大縮小」，在圈圈最大時點擊效果最好！\n2. 點擊有打到蚊子加分，如果範圍內「空無一物」揮空則會被判定扣減 1 格生命！\n3. 關卡長度與目標分數已拉長，點擊 Enter 開始體驗長效滅蚊！", width / 2, height / 2 + 20);
  
  textSize(24);
  fill(0, 102, 204);
  text("按下 [ ENTER ] 開始第一關", width / 2, height / 2 + 140);
}

function drawLevelUpScreen() {
  background(210, 245, 210);
  textAlign(CENTER, CENTER);
  fill(0);
  textSize(36);
  text("恭喜通過第 " + currentLevel + " 關！", width / 2, height / 2 - 50);
  
  textSize(20);
  fill(60);
  let nextTips = "";
  if (currentLevel === 1) {
    nextTips = "下一關挑戰：(1) 蚊子變多且速度些許變快  (2) 伸縮拍子的整體範圍變小！";
  } else if (currentLevel === 2) {
    nextTips = "下一關挑戰：(3) 蚊子更多！速度極快！ 拍子範圍稍小一點，且最大血量少 1 格！";
  }
  text(nextTips, width / 2, height / 2 + 20);

  textSize(24);
  fill(0, 128, 0);
  text("按下 [ ENTER ] 進入下一關挑戰", width / 2, height / 2 + 100);
}

function drawGameOverScreen() {
  background(255, 215, 215);
  textAlign(CENTER, CENTER);
  fill(180, 0, 0);
  textSize(48);
  text("GAME OVER", width / 2, height / 2 - 50);
  
  fill(0);
  textSize(20);
  text("你在第 " + currentLevel + " 關被叮得滿頭包。最終得分: " + score, width / 2, height / 2 + 20);
  text("按下 [ ENTER ] 重新回到第一關", width / 2, height / 2 + 100);
}

function drawWinScreen() {
  background(255, 242, 200);
  textAlign(CENTER, CENTER);
  fill(210, 105, 30);
  textSize(44);
  text("🎉 恭喜全部通關！終極滅蚊大師！ 🎉", width / 2, height / 2 - 50);
  
  fill(0);
  textSize(22);
  text("你成功撐過了高強度大軍的洗禮！最終總得分: " + score, width / 2, height / 2 + 20);
  text("按下 [ ENTER ] 重新遊玩", width / 2, height / 2 + 100);
}
