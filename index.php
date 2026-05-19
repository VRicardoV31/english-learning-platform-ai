<?php
// ILAEC_main_menu.php
// Single-file PHP + HTML + CSS + JS starter for ILAEC English School website (Main menu + sections)
// Save as ILAEC_main_menu.php and host on PHP-capable server (Apache/nginx+php)
// Make writable: /storage/chat_messages.json (for demo chat) or change path below

// Simple PHP chat endpoints and contact form handling (very basic; sanitize/replace in production)
$chat_file = __DIR__ . '/storage/chat_messages.json';
if (!file_exists(dirname($chat_file))) {
    @mkdir(dirname($chat_file), 0755, true);
}
if (!file_exists($chat_file)) {
    file_put_contents($chat_file, json_encode([]));
}

function send_json($data){
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

// Chat API: ?action=chat_send (POST: name, message) or ?action=chat_fetch (GET: since timestamp)
if (isset($_GET['action']) && $_GET['action']==='chat_send'){
    $inputName = substr(trim($_POST['name'] ?? 'Anon'),0,64);
    $inputMessage = trim($_POST['message'] ?? '');
    if ($inputMessage === '') send_json(['ok'=>false,'error'=>'Empty message']);
    $msgs = json_decode(file_get_contents($chat_file), true);
    if (!is_array($msgs)) $msgs = [];
    $item = ['name'=>$inputName,'message'=>$inputMessage,'ts'=>microtime(true)];
    $msgs[] = $item;
    file_put_contents($chat_file, json_encode($msgs));
    send_json(['ok'=>true,'message'=>$item]);
}
if (isset($_GET['action']) && $_GET['action']==='chat_fetch'){
    $since = floatval($_GET['since'] ?? 0);
    $msgs = json_decode(file_get_contents($chat_file), true);
    if (!is_array($msgs)) $msgs = [];
    $out = array_values(array_filter($msgs, function($m) use($since){ return ($m['ts'] ?? 0) > $since; }));
    send_json(['ok'=>true,'messages'=>$out,'now'=>microtime(true)]);
}

// Contact form handler (simple) - POST to same file with contact=1
$contact_result = null;
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['contact'])){
    $name = substr(trim($_POST['c_name'] ?? ''),0,128);
    $email = substr(trim($_POST['c_email'] ?? ''),0,128);
    $phone = substr(trim($_POST['c_phone'] ?? ''),0,32);
    $msg = trim($_POST['c_message'] ?? '');
    if ($email && $msg){
        // Very basic - in production use robust email library and validation
        $to = 'info@ilaec.example.com'; // <- replace with real address
        $subject = "Contacto ILAEC web: " . ($name?:'Sin nombre');
        $body = "Nombre: $name\nEmail: $email\nTelefono: $phone\n\nMensaje:\n$msg";
        // mail($to, $subject, $body); // uncomment when ready
        $contact_result = ['ok'=>true, 'notice'=>'Formulario enviado (demo). Reemplaza la dirección en el archivo PHP para enviar correo real.'];
    } else {
        $contact_result = ['ok'=>false, 'error'=>'Por favor completa correo y mensaje.'];
    }
}

?>
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>ILAEC - Instituto de Inglés</title>
  <meta name="description" content="ILAEC - Clases de inglés personalizadas, híbridas, presenciales y online. Profesores certificados, horarios flexibles y resultados reales." />
  <!-- Favicon -->
  <link rel="icon" href="data:;base64,iVBORw0KGgo=" />

  <style>
    /* ----------------- BASE RESET ----------------- */
    :root{
      --bg:#0f1724; /* deep navy */
      --card:#0b1220; 
      --muted:#97a0b8;
      --accent:#5dd3c9; /* soft teal */
      --accent-2:#6ea8fe;
      --glass: rgba(255,255,255,0.04);
      --glass-2: rgba(255,255,255,0.02);
      --radius:14px;
      --maxw:1200px;
      --easing:cubic-bezier(.2,.9,.2,1);
    }
    *{box-sizing:border-box}
    html,body{height:100%;margin:0;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial;line-height:1.4;color:#e6eef6;background:linear-gradient(180deg,var(--bg),#081025);}
    a{color:inherit;text-decoration:none}
    img{max-width:100%;display:block}
    .container{max-width:var(--maxw);margin:0 auto;padding:20px}

    /* ----------------- LOADER ----------------- */
    #loader{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,rgba(8,12,20,0.85),rgba(2,6,12,0.95));z-index:9999;backdrop-filter: blur(4px);}
    .loader-card{background:var(--card);padding:28px 32px;border-radius:18px;display:flex;gap:16px;align-items:center;box-shadow:0 8px 30px rgba(2,6,12,0.7);}
    .logo-mark{width:56px;height:56px;border-radius:12px;background:linear-gradient(135deg,var(--accent),var(--accent-2));display:flex;align-items:center;justify-content:center;color:#07202a;font-weight:800;font-size:20px}
    .loader-text{color:var(--muted)}
    .spinner{width:36px;height:36px;border-radius:50%;border:4px solid rgba(255,255,255,0.06);border-top-color:var(--accent);animation:spin 1s linear infinite}
    @keyframes spin{to{transform:rotate(360deg)}}

    /* ----------------- NAV ----------------- */
    header{position:sticky;top:12px;z-index:50}
    .nav{display:flex;align-items:center;justify-content:space-between;padding:10px 20px;background:linear-gradient(180deg,rgba(255,255,255,0.02),transparent);border-radius:18px}
    .brand{display:flex;align-items:center;gap:12px}
    .brand .name{font-weight:700;color:#f6fbff;font-size:20px}
    .nav-links{display:flex;gap:12px;align-items:center}
    .btn{background:linear-gradient(90deg,var(--accent),var(--accent-2));padding:8px 14px;border-radius:12px;color:#052029;font-weight:600}
    nav a{color:var(--muted);padding:8px 12px;border-radius:10px}
    nav a.active, nav a:hover{color:#eaf8f7;background:var(--glass)}

    /* ----------------- HERO ----------------- */
    .hero{display:grid;grid-template-columns:1fr 420px;gap:28px;align-items:center;padding:44px 0}
    .hero-card{background:linear-gradient(180deg,rgba(255,255,255,0.02),transparent);padding:28px;border-radius:var(--radius);box-shadow:0 10px 30px rgba(2,6,12,0.6);}
    .h-title{font-size:32px;color:#fff;margin:0 0 8px}
    .h-sub{color:var(--muted);margin:0 0 18px}
    .features{display:flex;flex-direction:column;gap:12px}
    .feature{background:var(--glass);padding:12px;border-radius:12px;display:flex;gap:12px;align-items:center}
    .feature .icon{width:44px;height:44px;border-radius:10px;background:linear-gradient(135deg,var(--accent),var(--accent-2));display:flex;align-items:center;justify-content:center;font-weight:700}

    .hero-media{position:relative;min-height:320px;border-radius:var(--radius);overflow:hidden}
    .hero-media .bg-layer{position:absolute;inset:0;background-image:url('https://images.unsplash.com/photo-1529070538774-1843cb3265df?q=80&w=1600&auto=format&fit=crop&ixlib=rb-4.0.3&s=example');background-size:cover;background-position:center;filter:contrast(1.02) saturate(1.05) brightness(.75);transform:scale(1.03);will-change:transform}
    .soft-overlay{position:absolute;inset:0;background:linear-gradient(180deg,rgba(3,6,12,0.2),rgba(2,6,20,0.55));}
    .media-content{position:absolute;left:20px;bottom:20px;color:#fff;}
    .media-content h3{margin:0}

    /* subtle parallax: adjust bg position on scroll via JS */

    /* ----------------- GRID / CARDS ----------------- */
    .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
    .card{background:var(--card);padding:16px;border-radius:12px;box-shadow:0 6px 20px rgba(2,6,12,0.6)}
    .muted{color:var(--muted);font-size:14px}

    /* ----------------- TESTIMONIALS */
    .testimonials{display:flex;gap:14px;overflow:hidden}
    .testimonials .t{min-width:300px}

    /* ----------------- SCHEDULE */
    .schedule{display:flex;flex-direction:column;gap:8px}
    .schedule .row{display:flex;justify-content:space-between;padding:10px;border-radius:10px;background:var(--glass-2)}

    /* ----------------- MODAL / CHAT ----------------- */
    .chat-toggle{position:fixed;right:20px;bottom:20px;z-index:80}
    .chat-btn{background:linear-gradient(135deg,var(--accent),var(--accent-2));padding:14px;border-radius:999px;box-shadow:0 8px 30px rgba(5,22,27,0.5);color:#042026;font-weight:700}
    .chat-window{position:fixed;right:20px;bottom:84px;width:340px;max-height:520px;background:var(--card);border-radius:14px;padding:12px;box-shadow:0 14px 60px rgba(2,6,12,0.6);display:flex;flex-direction:column}
    .chat-list{overflow:auto;flex:1;padding:8px;display:flex;flex-direction:column;gap:8px}
    .chat-msg{background:linear-gradient(180deg,rgba(255,255,255,0.02),transparent);padding:8px;border-radius:8px;max-width:80%}
    .chat-msg.me{margin-left:auto;background:linear-gradient(90deg,var(--accent-2),var(--accent));color:#052029}
    .chat-form{display:flex;gap:8px;margin-top:8px}
    .chat-form input{flex:1;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.04);background:transparent;color:#eaf8f7}
    .chat-form button{padding:8px 10px;border-radius:8px;border:0}

    /* ----------------- GALLERY ----------------- */
    .gallery{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}

    /* ----------------- NEWS */
    .news-list{display:flex;flex-direction:column;gap:10px}

    /* ----------------- FOOTER ----------------- */
    footer{padding:30px 0;color:var(--muted)}

    /* Responsive */
    @media (max-width:1000px){.hero{grid-template-columns:1fr;}.grid{grid-template-columns:1fr 1fr}.container{padding:12px}}
    @media (max-width:640px){.grid{grid-template-columns:1fr}.nav{flex-direction:column;gap:8px}}
  </style>
</head>
<body>

  <!-- LOADER -->
  <div id="loader" aria-hidden="true">
    <div class="loader-card">
      <div class="logo-mark">ILA</div>
      <div>
        <div style="font-weight:700;color:#fff">ILAEC</div>
        <div class="loader-text">Preparando una experiencia visual para aprender inglés...</div>
      </div>
      <div class="spinner"></div>
    </div>
  </div>

  <div class="container">
    <!-- NAV -->
    <header>
      <div class="nav">
        <div class="brand">
          <div class="logo-mark">ILA</div>
          <div>
            <div class="name">ILAEC</div>
            <div class="muted" style="font-size:12px">Aprende inglés con confianza</div>
          </div>
        </div>

        <div class="nav-links">
          <nav>
            <a href="#home" class="active">Inicio</a>
            <a href="#modalidades">Modalidades</a>
            <a href="#horarios">Horarios</a>
            <a href="#testimonios">Testimonios</a>
            <a href="#contacto">Contacto</a>
          </nav>
          <a class="btn" href="#inscribete">Inscríbete</a>
        </div>
      </div>
    </header>

    <!-- HERO -->
    <section id="home" class="hero">
      <div class="hero-card">
        <h1 class="h-title">Transforma tu inglés con clases diseñadas para ti</h1>
        <p class="h-sub">Clases personalizadas, híbridas, presenciales y online. Profesores certificados y planes flexibles.</p>
        <div class="features">
          <div class="feature"><div class="icon">P</div><div><strong>Personalizadas</strong><div class="muted">Lecciones hechas a medida según tu nivel y objetivos.</div></div></div>
          <div class="feature"><div class="icon">H</div><div><strong>Híbridas</strong><div class="muted">Combina lo mejor del aprendizaje en vivo y el estudio autónomo.</div></div></div>
          <div class="feature"><div class="icon">O</div><div><strong>Online & Presencial</strong><div class="muted">Flexibilidad para aprender desde casa o en nuestras instalaciones.</div></div></div>
        </div>

        <div style="display:flex;gap:10px;margin-top:18px">
          <a class="btn" href="#inscribete">Prueba gratis</a>
          <a href="#modalidades" style="color:var(--muted);align-self:center">Ver modalidades</a>
        </div>

        <hr style="margin:18px 0;border:none;border-top:1px solid rgba(255,255,255,0.03)">
        <div style="display:flex;gap:12px;align-items:center">
          <div style="display:flex;flex-direction:column">
            <small class="muted">Horarios de atención</small>
            <strong>Lunes a Viernes</strong>
            <span class="muted">9:00 - 20:00</span>
          </div>
          <div style="display:flex;flex-direction:column">
            <small class="muted">Teléfono</small>
            <strong>+52 33 1234 5678</strong>
            <span class="muted">WhatsApp y llamadas</span>
          </div>
        </div>
      </div>

      <div class="hero-media" aria-hidden="true">
        <div class="bg-layer" id="heroBg"></div>
        <div class="soft-overlay"></div>
        <div class="media-content">
          <h3>Clases que inspiran confianza</h3>
          <p class="muted">Mira fotos y videos reales de nuestros estudiantes</p>
        </div>
      </div>
    </section>

    <!-- GRID HIGHLIGHTS -->
    <section style="margin-top:20px">
      <div class="grid">
        <div class="card">
          <h4>Clases Personalizadas</h4>
          <p class="muted">Sesiones 1:1 centradas en tus objetivos, progreso diario y retroalimentación continua.</p>
        </div>
        <div class="card">
          <h4>Clases Híbridas</h4>
          <p class="muted">Acceso a contenido pregrabado + sesiones en vivo para practicar conversación.</p>
        </div>
        <div class="card">
          <h4>Clases Grupales (Presenciales y Online)</h4>
          <p class="muted">Ambiente social que potencia la práctica y la motivación.</p>
        </div>
      </div>
    </section>

    <!-- TESTIMONIALS -->
    <section id="testimonios" style="margin-top:28px">
      <h3>Lo que dicen nuestros estudiantes</h3>
      <div class="testimonials">
        <div class="card t">
          <strong>María G.</strong>
          <p class="muted">"Me ayudaron a ganar confianza para hablar. Mi pronunciación mejoró mucho en 3 meses."</p>
        </div>
        <div class="card t">
          <strong>Carlos R.</strong>
          <p class="muted">"Las clases personalizadas se adaptaron a mi ritmo. Ahora entiendo las películas sin subtítulos."</p>
        </div>
        <div class="card t">
          <strong>Ana P.</strong>
          <p class="muted">"La modalidad híbrida fue ideal: estudio en mi tiempo y prácticas presenciales los fines de semana."</p>
        </div>
      </div>
    </section>

    <!-- HORARIOS -->
    <section id="horarios" style="margin-top:28px">
      <h3>Horarios de atención</h3>
      <div class="schedule">
        <div class="row"><div>9:00 - 10:00</div><div class="muted">Clases individuales</div></div>
        <div class="row"><div>10:30 - 12:00</div><div class="muted">Grupal presencial</div></div>
        <div class="row"><div>13:00 - 14:00</div><div class="muted">Híbrido / Online</div></div>
        <div class="row"><div>17:00 - 20:00</div><div class="muted">Clases por la tarde</div></div>
      </div>
    </section>

    <!-- MODALIDADES -->
    <section id="modalidades" style="margin-top:28px">
      <h3>Modalidades</h3>
      <div class="grid" style="grid-template-columns:1fr 1fr">
        <div class="card">
          <h4>Personalizadas</h4>
          <p class="muted">Ventajas: progreso focalizado, contenido adaptado, feedback constante. Ideal para profesionales o estudiantes con objetivos claros.</p>
        </div>
        <div class="card">
          <h4>Híbridas</h4>
          <p class="muted">Ventajas: flexibilidad, acceso a material 24/7, práctica en vivo para conversación y presentaciones.</p>
        </div>
        <div class="card">
          <h4>Presenciales</h4>
          <p class="muted">Ventajas: interacción directa, actividades en grupo, inmersión en dinámicas reales.</p>
        </div>
        <div class="card">
          <h4>Online</h4>
          <p class="muted">Ventajas: aprende desde cualquier lugar, menos tiempos de traslado, sesiones grabadas para repasar.</p>
        </div>
      </div>
    </section>

    <!-- GALLERY (Photos & Videos) -->
    <section id="galeria" style="margin-top:28px">
      <h3>Galería</h3>
      <div class="gallery">
        <div><img src="https://images.unsplash.com/photo-1529070538774-1843cb3265df?q=80&w=800&auto=format&fit=crop&s=example" alt="clase"></div>
        <div><img src="https://images.unsplash.com/photo-1553729459-efe14ef6055d?q=80&w=800&auto=format&fit=crop&s=example" alt="students"></div>
        <div style="display:flex;flex-direction:column;gap:8px">
          <div style="height:120px;background:#081425;border-radius:8px;display:flex;align-items:center;justify-content:center;color:var(--muted)">Video promo</div>
          <div style="height:120px;background:#081425;border-radius:8px;display:flex;align-items:center;justify-content:center;color:var(--muted)">Tour</div>
        </div>
      </div>
    </section>

    <!-- NEWS / PROMOS -->
    <section id="noticias" style="margin-top:28px">
      <h3>Notas y promociones</h3>
      <div class="news-list">
        <div class="card"><strong>Promo: 20% en plan trimestral</strong><div class="muted">Válido hasta el 30 de noviembre. Cupos limitados.</div></div>
        <div class="card"><strong>Nuevo curso: Speaking intensivo</strong><div class="muted">4 semanas, práctica diaria y feedback personalizado.</div></div>
      </div>
    </section>

    <!-- MAP + CONTACT -->
    <section id="contacto" style="margin-top:28px;display:grid;grid-template-columns:1fr 420px;gap:18px;align-items:start">
      <div>
        <h3>Encuéntranos</h3>
        <!-- Replace the src with your Google Maps embed link or other map provider -->
        <div style="border-radius:12px;overflow:hidden;"> 
          <iframe title="Mapa ILAEC" src="https://www.google.com/maps?q=Guadalajara+Mexico&output=embed" style="width:100%;height:320px;border:0;display:block"></iframe>
        </div>

        <h4 style="margin-top:12px">Redes y contacto</h4>
        <div style="display:flex;gap:10px;align-items:center;margin-top:8px">
          <a href="#" aria-label="Facebook">Facebook</a>
          <a href="#" aria-label="Instagram">Instagram</a>
          <a href="#" aria-label="YouTube">YouTube</a>
        </div>

        <div style="margin-top:12px" class="muted">Correo: info@ilaec.example.com · Tel: +52 33 1234 5678</div>
      </div>

      <div>
        <h3>Contáctanos</h3>
        <?php if($contact_result): ?>
          <div style="padding:10px;border-radius:8px;background:rgba(8,20,28,0.6);margin-bottom:8px;color:#dff6ef">
            <?= htmlspecialchars($contact_result['notice'] ?? $contact_result['error']) ?>
          </div>
        <?php endif; ?>
        <form method="post" style="display:flex;flex-direction:column;gap:8px">
          <input type="hidden" name="contact" value="1">
          <input name="c_name" placeholder="Nombre" />
          <input name="c_email" placeholder="Correo" />
          <input name="c_phone" placeholder="Teléfono (opcional)" />
          <textarea name="c_message" rows="4" placeholder="Escribe tu mensaje"></textarea>
          <button class="btn" type="submit">Enviar mensaje</button>
        </form>
      </div>
    </section>

    <footer style="margin-top:28px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div class="muted">© <?= date('Y') ?> ILAEC - Todos los derechos reservados</div>
        <div class="muted">Diseño moderno • Experiencia elegante • Hecho para escuelas</div>
      </div>
    </footer>

  </div>

  <!-- CHAT WIDGET (demo) -->
  <div class="chat-toggle">
    <button id="openChat" class="chat-btn">Chat</button>
  </div>

  <div id="chatWindow" class="chat-window" style="display:none">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <strong>Chat ILAEC</strong>
      <button onclick="document.getElementById('chatWindow').style.display='none'" style="background:transparent;border:0;color:var(--muted)">Cerrar</button>
    </div>
    <div id="chatList" class="chat-list" aria-live="polite"></div>
    <form id="chatForm" class="chat-form" onsubmit="return sendChat();">
      <input id="chatName" placeholder="Tu nombre" value="Estudiante" />
      <input id="chatMessage" placeholder="Escribe..." />
      <button class="btn" type="submit">Enviar</button>
    </form>
  </div>

  <script>
    // Hide loader after assets ready / small timeout
    window.addEventListener('load', ()=>{
      setTimeout(()=>{document.getElementById('loader').style.display='none'},700);
    });

    // Parallax hero background subtle movement
    const bg = document.getElementById('heroBg');
    window.addEventListener('scroll', ()=>{
      const pos = window.scrollY * 0.12;
      if(bg) bg.style.transform = 'translateY('+pos+'px) scale(1.03)';
    });

    // Chat toggles + simple polling live chat
    const openChat = document.getElementById('openChat');
    const chatWindow = document.getElementById('chatWindow');
    openChat.addEventListener('click', ()=>{ chatWindow.style.display = chatWindow.style.display==='none'? 'flex':'none'; });

    let lastTs = 0;
    async function fetchChats(){
      try{
        const res = await fetch('?action=chat_fetch&since='+lastTs);
        const data = await res.json();
        if(data.ok){
          data.messages.forEach(m=>{ appendMsg(m); lastTs = Math.max(lastTs,m.ts); });
        }
      }catch(e){ /* ignore */ }
    }
    function appendMsg(m){
      const el = document.createElement('div');
      el.className = 'chat-msg';
      if((m.name || '').toLowerCase().includes('estudiante') || (m.name||'').toLowerCase().includes('yo')) el.classList.add('me');
      el.innerHTML = '<strong style="font-size:13px">'+escapeHtml(m.name)+'</strong><div style="font-size:14px">'+escapeHtml(m.message)+'</div>';
      document.getElementById('chatList').appendChild(el);
      document.getElementById('chatList').scrollTop = document.getElementById('chatList').scrollHeight;
    }
    function escapeHtml(s){ return String(s).replace(/[&<>\"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','\\':'&#92;','"':'&quot;'}[c]; }); }

    async function sendChat(){
      const name = document.getElementById('chatName').value || 'Anon';
      const message = document.getElementById('chatMessage').value || '';
      if(!message.trim()) return false;
      try{
        const form = new FormData();
        form.append('name', name);
        form.append('message', message);
        const res = await fetch('?action=chat_send', {method:'POST',body:form});
        const data = await res.json();
        if(data.ok){ appendMsg(data.message); document.getElementById('chatMessage').value=''; }
      }catch(e){ console.error(e); }
      return false;
    }

    // Poll every 2.5s - light weight for demo. In production use websockets or third-party.
    setInterval(fetchChats, 2500);
    fetchChats();

    // Smooth in-page nav and active link
    document.querySelectorAll('nav a').forEach(a=>{
      a.addEventListener('click', (e)=>{ e.preventDefault(); document.querySelectorAll('nav a').forEach(x=>x.classList.remove('active')); a.classList.add('active'); const id = a.getAttribute('href'); document.querySelector(id).scrollIntoView({behavior:'smooth'}); });
    });
  </script>

  <!-- OPTIONAL: third-party live chat integration (recommended for true live support)
       Replace 'YOUR_TAWK_ID' with your Tawk.to property ID and uncomment.
  <script type="text/javascript">
  var Tawk_API=Tawk_API||{}, Tawk_LoadStart=new Date();
  (function(){
  var s1=document.createElement("script"),s0=document.getElementsByTagName("script")[0];
  s1.async=true;
  s1.src='https://embed.tawk.to/YOUR_TAWK_ID/default';
  s1.charset='UTF-8';
  s1.setAttribute('crossorigin','*');
  s0.parentNode.insertBefore(s1,s0);
  })();
  </script>
  -->

</body>
</html>
