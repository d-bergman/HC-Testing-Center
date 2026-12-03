import{a as T}from"./chunk-FFAOHTLT.js";import{E as $,a as l,b as I,c as w,d as C,e as p,f as M,k as s,s as a,t as B,v as b,x as h,y as L}from"./chunk-HTTUFRQA.js";await $();var D=l(s,"guides"),k=document.getElementById("guideTitleInput"),S=document.getElementById("guideCategoryInput"),A=document.getElementById("guideContentInput"),_=document.getElementById("addGuideBtn"),y=document.getElementById("guideError"),v=document.getElementById("guideList"),F=document.getElementById("guideCount"),x=document.getElementById("guideSearchInput"),r=document.getElementById("guideCategoryFilter"),z=document.getElementById("guideImageModal"),j=new bootstrap.Modal(z),J=document.getElementById("guideImageViewer"),K=document.getElementById("viewGuideModal"),Q=new bootstrap.Modal(K),W=document.getElementById("viewGuideTitle"),X=document.getElementById("viewGuideMeta"),Y=document.getElementById("viewGuideContent"),Z=document.getElementById("editGuideModal"),O=new bootstrap.Modal(Z),H=document.getElementById("editGuideTitleInput"),N=document.getElementById("editGuideCategoryInput"),P=document.getElementById("editGuideContentInput"),E=document.getElementById("editGuideError"),ee=document.getElementById("saveEditGuideBtn"),te=document.getElementById("deleteGuideModal"),U=new bootstrap.Modal(te),ne=document.getElementById("deleteGuideMessage"),oe=document.getElementById("confirmDeleteGuideBtn"),m=null,g=null,c=[];function de(t){let e=(t||"").replace(/[#*_>`~-]/g,"").replace(/\[(.*?)\]\(.*?\)/g,"$1").replace(/\s+/g," ").trim();return e?e.length>220?`${e.slice(0,220)}...`:e:"No summary available."}function f(){v.innerHTML="";let t=2880*60*1e3,e=Date.now(),n=x.value.trim().toLowerCase(),d=r.value,i=c.filter(o=>{let u=[o.title,o.category,o.content].join(" ").toLowerCase().includes(n),q=!d||o.category===d;return u&&q});if(F.textContent=`${i.length} ${i.length===1?"guide":"guides"}`,!i.length){v.innerHTML='<div class="empty-state">No guides found.</div>';return}i.forEach(o=>{let u=document.createElement("div");u.className="resource-item",u.innerHTML=`
      <div class="resource-main">
        <div class="resource-title-row">
          <button
            type="button"
            class="guide-title-button"
            onclick="openGuideModal('${o.id}')"
          >
            ${a(o.title)}
          </button>

          ${o.pinned?'<span class="resource-pin-badge">\u{1F4CC} Pinned</span>':""}

          ${o.createdAtMs&&e-o.createdAtMs<=t?'<span class="resource-new-badge">New</span>':""}
        </div>

        <div class="resource-meta">
          ${a(o.category||"Uncategorized")} \u2022 Created ${a(o.createdAt||"-")} \u2022 Opened ${o.openCount||0} times
        </div>

        ${o.updatedAt?`<div class="resource-meta">Last edited ${a(o.updatedAt)}</div>`:""}

        <div class="resource-description">
          ${a(de(o.content))}
        </div>
      </div>

      <div class="resource-actions">
        <button
          class="btn btn-primary-custom resource-open-btn"
          onclick="openGuideModal('${o.id}')"
        >
          Open
        </button>

        <button
          class="resource-edit-btn"
          onclick="openEditGuideModal('${o.id}')"
        >
          Edit
        </button>

        <button
          class="resource-edit-btn"
          onclick="toggleGuidePin('${o.id}')"
        >
          ${o.pinned?"Unpin":"Pin"}
        </button>

        <button
          class="resource-delete-btn"
          onclick="openDeleteGuideModal('${o.id}')"
        >
          Delete
        </button>
      </div>
    `,v.appendChild(u)})}function ie(){let t=r.value,e=[...new Set(c.map(n=>n.category).filter(Boolean).sort())];r.innerHTML='<option value="">All Categories</option>',e.forEach(n=>{let d=document.createElement("option");d.value=n,d.textContent=n,r.appendChild(d)}),r.value=e.includes(t)?t:""}async function ae(){let t=k.value.trim(),e=S.value.trim(),n=A.value.trim();if(y.textContent="",!t||!n){y.textContent="Title and guide content are required.";return}let d=I(D),i={id:d.key,title:t,category:e,content:n,createdAt:new Date().toLocaleString(),createdAtMs:Date.now()};await C(d,i),k.value="",S.value="",A.value=""}_.addEventListener("click",t=>h(t.currentTarget,ae,y));x.addEventListener("input",f);r.addEventListener("change",f);window.openGuideModal=async function(t){let e=c.find(n=>n.id===t);e&&(await T(s,"guides",t),W.textContent=e.title||"Guide",X.textContent=`${a(e.category||"Uncategorized")} \u2022 Opened ${(e.openCount||0)+1} times`,Y.innerHTML=B(e.content||""),Q.show())};window.openEditGuideModal=async function(t){let e=c.find(n=>n.id===t);e&&(m=t,E.textContent="",H.value=e.title||"",N.value=e.category||"",P.value=e.content||"",O.show())};ee.addEventListener("click",async()=>{if(!c.find(i=>i.id===m))return;let e=H.value.trim(),n=N.value.trim(),d=P.value.trim();if(E.textContent="",!e||!d){E.textContent="Title and guide content are required.";return}await p(l(s,`guides/${m}`),{title:e,category:n,content:d,updatedAt:new Date().toLocaleString(),updatedAtMs:Date.now()}),O.hide(),m=null});window.toggleGuidePin=async function(t){let e=c.find(n=>n.id===t);e&&await p(l(s,`guides/${t}`),{pinned:!e.pinned})};window.openDeleteGuideModal=async function(t){let e=c.find(n=>n.id===t);e&&(g=t,ne.textContent=`Delete guide "${a(e.title)}"?`,U.show())};oe.addEventListener("click",async()=>{g&&(await w(l(s,`guides/${g}`)),U.hide(),g=null)});M(D,t=>{let e=t.val()||{};c=b(t).sort((n,d)=>(n.pinned||!1)!==(d.pinned||!1)?(d.pinned||!1)-(n.pinned||!1):(d.createdAtMs||0)-(n.createdAtMs||0)),ie(),f()});async function ce(){try{let t=L;document.querySelectorAll(".app-version").forEach(e=>{e.textContent=t})}catch(t){console.error("Unable to load version.",t)}}var se=document.getElementById("sidebarToggleBtn"),re=document.getElementById("sidebarCloseBtn"),V=document.getElementById("appSidebar"),G=document.getElementById("sidebarOverlay");function ue(){V.classList.add("open"),G.classList.add("show")}function R(){V.classList.remove("open"),G.classList.remove("show")}se?.addEventListener("click",ue);re?.addEventListener("click",R);G?.addEventListener("click",R);document.addEventListener("click",t=>{let e=t.target.closest("#viewGuideContent img");e&&(J.src=e.src,j.show())});ce();
