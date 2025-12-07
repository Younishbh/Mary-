var canvas = document.getElementById("heart");
var ctx = canvas.getContext("2d");

var width = canvas.width = window.innerWidth;
var height = canvas.height = window.innerHeight;

// التعامل مع تغيير حجم الشاشة
window.onresize = function() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
  initTextPoints(); 
};

var heartPointsCount = 4000; 
var heartParticles = [];
var textParticles = []; 
var textPoints = [];    

var time = 0;
var showText = false; 

// 1. تجهيز نقاط القلب الأحمر
var rand = Math.random;
for (var i = 0; i < heartPointsCount; i++) {
  var x = rand() * width;
  var y = rand() * height;
  heartParticles[i] = {
    vx: 0, vy: 0,
    speed: rand() + 5,
    force: 0.2 * rand() + 0.7,
    f: "hsla(0," + ~~(40 * rand() + 60) + "%," + ~~(60 * rand() + 20) + "%,.3)",
    trace: []
  };
  for (var k = 0; k < 30; k++) heartParticles[i].trace[k] = {x: x, y: y};
}

// 2. دالة لاستخراج نقاط النص (Mary)
function initTextPoints() {
  var offCanvas = document.createElement('canvas');
  var offCtx = offCanvas.getContext('2d');
  offCanvas.width = width;
  offCanvas.height = height;
  
  var fontSize = Math.min(width, height) / 4; // تكبير الخط قليلاً ليكون أوضح
  offCtx.font = "bold " + fontSize + "px sans-serif"; // خط عريض وواضح
  offCtx.fillStyle = "white";
  offCtx.textAlign = "center";
  offCtx.textBaseline = "middle";
  offCtx.fillText("Mary", width / 2, height / 2);

  var imageData = offCtx.getImageData(0, 0, width, height).data;
  textPoints = [];
  
  var density = 5; // تقليل الكثافة قليلاً لتحسين الأداء
  for (var y = 0; y < height; y += density) {
    for (var x = 0; x < width; x += density) {
      var index = (y * width + x) * 4;
      if (imageData[index + 3] > 128) { 
        textPoints.push({x: x, y: y});
      }
    }
  }

  // إذا لم تكن المصفوفة مهيأة، نملؤها
  if (textParticles.length === 0) {
      // ننشئ فراشات بعدد النقاط الموجودة في الاسم
      // وإذا كانت النقاط كثيرة جداً نحدد سقفاً للأداء
      var maxParticles = 1500; 
      var count = Math.min(textPoints.length, maxParticles);
      
      for (var i = 0; i < count; i++) {
        textParticles[i] = {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: 0, vy: 0,
          baseSize: Math.random() * 2 + 1.5, // الحجم الأساسي
          color: "hsla(300, 100%, 80%, 0.9)", // وردي مشرق
          flutter: Math.random() * Math.PI * 2 
        };
      }
  }
}

initTextPoints();

setTimeout(function() {
    showText = true;
}, 3000);

// 3. حلقة الرسم الرئيسية
var loop = function() {
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "rgba(0, 0, 0, 0.1)";
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "lighter";

  time += 0.01;

  // --- رسم القلب الأحمر ---
  for (var i = 0; i < heartPointsCount; i++) {
    var u = heartParticles[i];
    var t = (i / heartPointsCount) * Math.PI * 2;
    var x = 16 * Math.pow(Math.sin(t), 3);
    var y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    
    var scale = Math.min(width, height) / 35; 
    var targetX = x * scale + width / 2;
    var targetY = y * scale + height / 2;

    var dx = targetX - u.trace[0].x;
    var dy = targetY - u.trace[0].y;
    
    u.vx += dx / 100 * u.speed;
    u.vy += dy / 100 * u.speed;
    u.vx *= u.force;
    u.vy *= u.force;
    u.trace[0].x += u.vx;
    u.trace[0].y += u.vy;

    for (var k = 0; k < u.trace.length - 1;) {
        var T = u.trace[k];
        var N = u.trace[++k];
        N.x -= 0.4 * (N.x - T.x);
        N.y -= 0.4 * (N.y - T.y);
    }
    
    ctx.fillStyle = u.f;
    for (var k = 0; k < u.trace.length; k++) {
        ctx.fillRect(u.trace[k].x, u.trace[k].y, 1, 1);
    }
  }

  // --- رسم اسم Mary بالفراشات ---
  if (showText && textParticles.length > 0) {
      for (var i = 0; i < textParticles.length; i++) {
          var targetIndex = Math.floor(i / textParticles.length * textPoints.length);
          var target = textPoints[targetIndex];
          
          // حماية إضافية في حال كانت النقاط فارغة
          if (!target) continue;

          var p = textParticles[i];

          var dx = target.x - p.x;
          var dy = target.y - p.y;
          
          p.vx += (dx * 0.04) + Math.sin(time * 10 + p.flutter) * 0.3;
          p.vy += (dy * 0.04) + Math.cos(time * 10 + p.flutter) * 0.3;
          
          p.vx *= 0.92; 
          p.vy *= 0.92;
          
          p.x += p.vx;
          p.y += p.vy;

          ctx.fillStyle = p.color;
          ctx.beginPath();
          
          // --- التصحيح هنا ---
          // نستخدم Math.abs لضمان أن الحجم لا يكون سالباً أبداً
          var wingSize = p.baseSize * (0.6 + 0.4 * Math.sin(time * 15 + p.flutter));
          
          // حماية إضافية: إذا كان الرقم صغيراً جداً، نجعله 0.1
          if (wingSize < 0.1) wingSize = 0.1;

          ctx.arc(p.x, p.y, wingSize, 0, Math.PI * 2);
          ctx.fill();
      }
  }

  window.requestAnimationFrame(loop);
};

loop();