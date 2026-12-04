import"./chunk-6NVDHRY2.js";import{E as C,a as i,b as y,c as w,d as E,e as m,f as F,k as c,s as a,v as I,x as B,y as M}from"./chunk-6FF27KQR.js";await C();var L=i(c,"faqs"),b=document.getElementById("faqQuestionInput"),h=document.getElementById("faqCategoryInput"),A=document.getElementById("faqAnswerInput"),H=document.getElementById("addFaqBtn"),g=document.getElementById("faqError"),p=document.getElementById("faqList"),U=document.getElementById("faqCount"),$=document.getElementById("faqSearchInput"),r=document.getElementById("faqCategoryFilter"),O=document.getElementById("editFaqModal"),S=new bootstrap.Modal(O),x=document.getElementById("editFaqQuestionInput"),T=document.getElementById("editFaqCategoryInput"),k=document.getElementById("editFaqAnswerInput"),q=document.getElementById("editFaqError"),V=document.getElementById("saveEditFaqBtn"),_=document.getElementById("deleteFaqModal"),D=new bootstrap.Modal(_),z=document.getElementById("deleteFaqMessage"),j=document.getElementById("confirmDeleteFaqBtn"),G=document.getElementById("viewFaqModal"),J=new bootstrap.Modal(G),K=document.getElementById("viewFaqTitle"),W=document.getElementById("viewFaqMeta"),X=document.getElementById("viewFaqAnswer"),d=[],l=null,u=null;window.openFaqModal=async function(t){let e=d.find(o=>o.id===t);e&&(K.textContent=e.question||"FAQ",W.textContent=`${a(e.category||"Uncategorized")} \u2022 Created ${a(e.createdAt||"-")}`,X.textContent=e.answer||"",J.show())};function Y(t){return t.createdAtMs&&Date.now()-t.createdAtMs<=1728e5}function Z(t){let e=(t||"").replace(/\s+/g," ").trim();return e?e.length>220?`${e.slice(0,220)}...`:e:"No answer added."}function f(){p.innerHTML="";let t=$.value.trim().toLowerCase(),e=r.value,o=d.filter(n=>{let R=[n.question,n.category,n.answer].join(" ").toLowerCase().includes(t),P=!e||n.category===e;return R&&P});if(U.textContent=`${o.length} ${o.length===1?"FAQ":"FAQs"}`,!o.length){p.innerHTML='<div class="empty-state">No FAQs found.</div>';return}o.forEach(n=>{let s=document.createElement("div");s.className="resource-item",s.innerHTML=`
      <div class="resource-main">
        <div class="resource-title-row">
          <button
  type="button"
  class="guide-title-button"
  onclick="openFaqModal('${n.id}')"
>
  ${a(n.question)}
</button>

          ${n.pinned?'<span class="resource-pin-badge">\u{1F4CC} Pinned</span>':""}

          ${Y(n)?'<span class="resource-new-badge">New</span>':""}
        </div>

        <div class="resource-meta">
          ${a(n.category||"Uncategorized")} \u2022 Created ${a(n.createdAt||"-")}
        </div>

        ${n.updatedAt?`<div class="resource-meta">Last edited ${a(n.updatedAt)}</div>`:""}

        <div class="resource-description">
          ${a(Z(n.answer))}
        </div>
      </div>

      <div class="resource-actions">
        <button
          class="resource-edit-btn"
          onclick="toggleFaqPin('${n.id}')"
        >
          ${n.pinned?"Unpin":"Pin"}
        </button>

        <button
          class="resource-edit-btn"
          onclick="openEditFaqModal('${n.id}')"
        >
          Edit
        </button>

        <button
          class="resource-delete-btn"
          onclick="openDeleteFaqModal('${n.id}')"
        >
          Delete
        </button>
      </div>
    `,p.appendChild(s)})}function ee(){let t=r.value,e=[...new Set(d.map(o=>o.category).filter(Boolean).sort())];r.innerHTML='<option value="">All Categories</option>',e.forEach(o=>{let n=document.createElement("option");n.value=o,n.textContent=o,r.appendChild(n)}),r.value=e.includes(t)?t:""}async function te(){let t=b.value.trim(),e=h.value.trim(),o=A.value.trim();if(g.textContent="",!t||!o){g.textContent="Question and answer are required.";return}let n=y(L),s={id:n.key,question:t,category:e,answer:o,pinned:!1,createdAt:new Date().toLocaleString(),createdAtMs:Date.now()};await E(n,s),b.value="",h.value="",A.value=""}window.toggleFaqPin=async function(t){let e=d.find(o=>o.id===t);e&&await m(i(c,`faqs/${t}`),{pinned:!e.pinned})};window.openEditFaqModal=async function(t){let e=d.find(o=>o.id===t);e&&(l=t,q.textContent="",x.value=e.question||"",T.value=e.category||"",k.value=e.answer||"",S.show())};V.addEventListener("click",async()=>{if(!d.find(s=>s.id===l))return;let e=x.value.trim(),o=T.value.trim(),n=k.value.trim();if(q.textContent="",!e||!n){q.textContent="Question and answer are required.";return}await m(i(c,`faqs/${l}`),{question:e,category:o,answer:n,updatedAt:new Date().toLocaleString(),updatedAtMs:Date.now()}),S.hide(),l=null});window.openDeleteFaqModal=async function(t){let e=d.find(o=>o.id===t);e&&(u=t,z.textContent=`Delete FAQ "${a(e.question)}"?`,D.show())};j.addEventListener("click",async()=>{u&&(await w(i(c,`faqs/${u}`)),D.hide(),u=null)});H.addEventListener("click",t=>B(t.currentTarget,te,g));$.addEventListener("input",f);r.addEventListener("change",f);F(L,t=>{let e=t.val()||{};d=I(t).sort((o,n)=>(o.pinned||!1)!==(n.pinned||!1)?(n.pinned||!1)-(o.pinned||!1):(n.createdAtMs||0)-(o.createdAtMs||0)),ee(),f()});async function ne(){try{let t=M;document.querySelectorAll(".app-version").forEach(e=>{e.textContent=t})}catch(t){console.error("Unable to load version.",t)}}ne();var oe=document.getElementById("sidebarToggleBtn"),ae=document.getElementById("sidebarCloseBtn"),Q=document.getElementById("appSidebar"),v=document.getElementById("sidebarOverlay");function se(){Q.classList.add("open"),v.classList.add("show")}function N(){Q.classList.remove("open"),v.classList.remove("show")}oe?.addEventListener("click",se);ae?.addEventListener("click",N);v?.addEventListener("click",N);
