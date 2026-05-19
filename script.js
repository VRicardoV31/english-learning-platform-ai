// script.js
document.addEventListener('DOMContentLoaded', () => {
  // Remove loading screen
  const loading = document.getElementById('loading-screen');
  setTimeout(() => {
    if (loading) {
      loading.setAttribute('aria-hidden', 'true');
      loading.remove();
    }
  }, 900);

  // Year
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Build schedule grid (example data)
  const scheduleGrid = document.getElementById('schedule-grid');
  if (scheduleGrid) {
    const hours = ["09:00","10:00","11:00","12:00","14:00","15:00","16:00","18:00","19:00"];
    const days = ["Lun","Mar","Mié","Jue","Vie","Sáb"];
    const wrapper = document.createElement('div');

    hours.forEach(h => {
      const row = document.createElement('div');
      row.className = 'day-row';
      const hourCell = document.createElement('div');
      hourCell.className = 'cell';
      hourCell.textContent = h;
      row.appendChild(hourCell);
      days.forEach(d => {
        const cell = document.createElement('div');
        cell.className = 'cell';
        // random example content
        cell.textContent = Math.random() > 0.6 ? 'Clase abierta' : 'Disponible';
        row.appendChild(cell);
      });
      wrapper.appendChild(row);
    });
    scheduleGrid.appendChild(wrapper);
  }

  // Testimonials carousel (simple)
  const sample = [
    { name: "María G.", role: "Estudiante - B2", text: "Gracias a ILAEC mi pronunciación mejoró y ahora me siento segura hablando con nativos." },
    { name: "Javier R.", role: "Padre de familia", text: "Mi hija pasó de A2 a B1 en 6 meses gracias al plan personalizado." },
    { name: "Ana P.", role: "Profesional", text: "Las clases híbridas me permiten practicar tanto en línea como en la escuela. Excelente metodología." }
  ];
  let testiIndex = 0;
  const testiText = document.getElementById('testi-text');
  const testiName = document.getElementById('testi-name');
  const testiRole = document.getElementById('testi-role');
  const testiDots = document.getElementById('testi-dots');
  if (testiText && testiName && testiRole && testiDots) {
    // build dots
    sample.forEach((s,i)=>{
      const btn = document.createElement('button');
      btn.className = 'dot';
      btn.style.background = i===0 ? '#4f46e5' : '#d1d5db';
      btn.addEventListener('click', ()=> { showTesti(i); });
      testiDots.appendChild(btn);
    });
    function showTesti(i){
      testiIndex = i;
      testiText.textContent = `“${sample[i].text}”`;
      testiName.textContent = sample[i].name;
      testiRole.textContent = sample[i].role;
      // update dots
      Array.from(testiDots.children).forEach((b,idx)=> b.style.background = idx===i ? '#4f46e5' : '#d1d5db' );
    }
    setInterval(()=> showTesti((testiIndex+1)%sample.length), 4000);
  }

  // Contact form
  const contactForm = document.getElementById('contact-form');
  const contactResult = document.getElementById('contact-result');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const data = {
        name: form.name.value,
        email: form.email.value,
        message: form.message.value
      };
      contactResult.textContent = 'Enviando...';
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify(data)
        });
        const json = await res.json();
        if (json.ok) {
          contactResult.textContent = 'Mensaje enviado. Gracias — nos pondremos en contacto pronto.';
          form.reset();
        } else {
          contactResult.textContent = 'Error al enviar. Intenta más tarde.';
        }
      } catch (err) {
        contactResult.textContent = 'Error de red. Verifica tu conexión.';
        console.error(err);
      }
    });
  }

  // WhatsApp button
  const btnWa = document.getElementById('btn-whatsapp');
  if (btnWa) btnWa.addEventListener('click', ()=> {
    window.open('https://wa.me/525551234567?text=Hola%20ILAEC,%20tengo%20una%20consulta', '_blank');
  });

  // Chat widget
  const openChat = document.getElementById('open-chat');
  const chatWidget = document.getElementById('chat-widget');
  const closeChat = document.getElementById('close-chat');
  const chatForm = document.getElementById('chat-form');
  const chatBody = document.getElementById('chat-body');

  function setChatVisible(visible){
    if (!chatWidget) return;
    chatWidget.setAttribute('aria-hidden', visible ? 'false' : 'true');
  }

  if (openChat) openChat.addEventListener('click', ()=> setChatVisible(true));
  if (closeChat) closeChat.addEventListener('click', ()=> setChatVisible(false));

  if (chatForm && chatBody) {
    chatForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = chatForm.msg;
      const text = input.value.trim();
      if (!text) return;
      appendChatMessage('user', text);
      input.value = '';
      appendChatMessage('agent', 'Escribiendo...');
      // send to backend to get simulated reply
      try {
        const r = await fetch('/api/chat', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({text})
        });
        const j = await r.json();
        // replace last agent 'typing' with reply
        const agentMsgs = chatBody.querySelectorAll('.msg.agent');
        if (agentMsgs.length) agentMsgs[agentMsgs.length-1].textContent = j.reply || 'Gracias por tu mensaje.';
        chatBody.scrollTop = chatBody.scrollHeight;
      } catch (err) {
        console.error(err);
      }
    });
  }

  function appendChatMessage(who, text){
    if (!chatBody) return;
    const d = document.createElement('div');
    d.className = 'msg ' + (who === 'user' ? 'user' : 'agent');
    d.textContent = text;
    d.style.padding = '8px';
    d.style.borderRadius = '8px';
    d.style.maxWidth = '80%';
    if (who === 'user') { d.style.background = '#4f46e5'; d.style.color = '#fff'; d.style.marginLeft = 'auto'; }
    else { d.style.background = '#f3f4f6'; d.style.color = '#111827'; }
    chatBody.appendChild(d);
    chatBody.scrollTop = chatBody.scrollHeight;
  }

});
