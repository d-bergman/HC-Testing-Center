import{a as k}from"./chunk-LDTGDSAG.js";import{D as $,g as d,h as m,l as B,m as w,n as C,o as b,p as v,r as s,t as a,u as M,w as h,x as L}from"./chunk-5RNC5BQ2.js";await $();var U=m(d,"resources"),D=document.getElementById("resourceTitleInput"),S=document.getElementById("resourceUrlInput"),T=document.getElementById("resourceCategoryInput"),A=document.getElementById("resourceDescriptionInput"),z=document.getElementById("addResourceBtn"),f=document.getElementById("resourceError"),y=document.getElementById("resourceList"),G=document.getElementById("resourceCount"),O=document.getElementById("resourceSearchInput"),u=document.getElementById("resourceCategoryFilter"),J=document.getElementById("editResourceModal"),x=new bootstrap.Modal(J),P=document.getElementById("editResourceTitleInput"),H=document.getElementById("editResourceUrlInput"),N=document.getElementById("editResourceCategoryInput"),_=document.getElementById("editResourceDescriptionInput"),E=document.getElementById("editResourceError"),K=document.getElementById("saveEditResourceBtn"),Q=document.getElementById("deleteResourceModal"),q=new bootstrap.Modal(Q),W=document.getElementById("deleteResourceMessage"),X=document.getElementById("confirmDeleteResourceBtn"),p=null,g=null,c=[];function R(){y.innerHTML="";let e=O.value.trim().toLowerCase(),n=u.value,o=c.filter(t=>{let l=[t.title,t.category,t.description,t.url].join(" ").toLowerCase().includes(e),j=!n||t.category===n;return l&&j});if(G.textContent=`${o.length} ${o.length===1?"resource":"resources"}`,!o.length){y.innerHTML='<div class="empty-state">No resources found.</div>';return}let r=2880*60*1e3,i=Date.now();o.forEach(t=>{let l=document.createElement("div");l.className="resource-item",l.innerHTML=`
  <div class="resource-main">
    <div class="resource-title-row">
  <a
    class="resource-title-link"
    href="${s(a(t.url))}"
    target="_blank"
    rel="noopener noreferrer"
    onclick="trackResourceOpen('${t.id}')"
  >
    ${s(t.title)}
  </a>

  ${t.pinned?'<span class="resource-pin-badge">\u{1F4CC} Pinned</span>':""}

  ${t.createdAtMs&&i-t.createdAtMs<=r?'<span class="resource-new-badge">New</span>':""}
</div>

    <div class="resource-meta">
      ${s(t.category||"Uncategorized")} \u2022 ${s(t.createdAt||"-")} \u2022 Opened ${t.openCount||0} times
    </div>

    ${t.description?`<div class="resource-description">${s(t.description)}</div>`:""}

    <!-- <div class="resource-url">${s(a(t.url))}</div> -->
  </div>

  <div class="resource-actions">
    <a
      class="btn btn-primary-custom resource-open-btn"
      href="${s(a(t.url))}"
      target="_blank"
      rel="noopener noreferrer"
      onclick="trackResourceOpen('${t.id}')"
    >
      Open
    </a>

    <button
      class="resource-edit-btn"
      onclick="openEditResourceModal('${t.id}')"
    >
      Edit
    </button>

    <button
        class="resource-edit-btn"
        onclick="toggleResourcePin('${t.id}')"
        >
        ${t.pinned?"Unpin":"Pin"}
    </button>

    <button
      class="resource-delete-btn"
      onclick="openDeleteResourceModal('${t.id}')"
    >
      Delete
    </button>
  </div>
`,y.appendChild(l)})}function Y(){let e=u.value,n=[...new Set(c.map(o=>o.category).filter(Boolean).sort())];u.innerHTML='<option value="">All Categories</option>',n.forEach(o=>{let r=document.createElement("option");r.value=o,r.textContent=o,u.appendChild(r)}),u.value=n.includes(e)?e:""}async function Z(){let e=D.value.trim(),n=a(S.value.trim()),o=T.value.trim(),r=A.value.trim();if(f.textContent="",!e||!n){f.textContent="Title and URL are required.";return}let i=w(U),t={id:i.key,title:e,url:n,category:o,description:r,createdAt:new Date().toLocaleString(),createdAtMs:Date.now()};await C(i,t),D.value="",S.value="",T.value="",A.value=""}z.addEventListener("click",e=>h(e.currentTarget,Z,f));O.addEventListener("input",R);u.addEventListener("change",R);B(U,e=>{let n=e.val()||{};c=M(e).sort((o,r)=>(o.pinned||!1)!==(r.pinned||!1)?(r.pinned||!1)-(o.pinned||!1):(r.createdAtMs||0)-(o.createdAtMs||0)),Y(),R()});window.toggleResourcePin=async function(e){let n=c.find(o=>o.id===e);n&&await v(m(d,`resources/${e}`),{pinned:!n.pinned})};window.openEditResourceModal=async function(e){let n=c.find(o=>o.id===e);n&&(p=e,E.textContent="",P.value=n.title||"",H.value=n.url||"",N.value=n.category||"",_.value=n.description||"",x.show())};K.addEventListener("click",async()=>{if(!c.find(t=>t.id===p))return;let n=P.value.trim(),o=a(H.value.trim()),r=N.value.trim(),i=_.value.trim();if(E.textContent="",!n||!o){E.textContent="Title and URL are required.";return}await v(m(d,`resources/${p}`),{title:n,url:o,category:r,description:i,updatedAt:new Date().toLocaleString(),updatedAtMs:Date.now()}),x.hide(),p=null});window.trackResourceOpen=async function(e){c.find(o=>o.id===e)&&await k(d,"resources",e)};window.openDeleteResourceModal=async function(e){let n=c.find(o=>o.id===e);n&&(g=e,W.textContent=`Delete resource "${s(n.title)}"?`,q.show())};X.addEventListener("click",async()=>{g&&(await b(m(d,`resources/${g}`)),q.hide(),g=null)});async function ee(){try{let e=L;document.querySelectorAll(".app-version").forEach(n=>{n.textContent=e})}catch(e){console.error("Unable to load version.",e)}}var te=document.getElementById("sidebarToggleBtn"),ne=document.getElementById("sidebarCloseBtn"),V=document.getElementById("appSidebar"),I=document.getElementById("sidebarOverlay");function oe(){V.classList.add("open"),I.classList.add("show")}function F(){V.classList.remove("open"),I.classList.remove("show")}te?.addEventListener("click",oe);ne?.addEventListener("click",F);I?.addEventListener("click",F);ee();
