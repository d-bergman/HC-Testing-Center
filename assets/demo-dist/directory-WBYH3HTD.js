import"./chunk-YQZIASCW.js";import{D as $,g as l,h as u,l as h,m as w,n as N,o as b,p as v,r as s,u as L,w as M,x as C}from"./chunk-SRPST7UD.js";await $();var T=u(l,"instructors"),x=document.getElementById("firstNameInput"),D=document.getElementById("lastNameInput"),P=document.getElementById("departmentInput"),A=document.getElementById("codeInput"),S=document.getElementById("extensionInput"),k=document.getElementById("alternatePhoneInput"),K=document.getElementById("addInstructorBtn"),f=document.getElementById("instructorError"),E=document.getElementById("instructorList"),Q=document.getElementById("instructorCount"),F=document.getElementById("instructorSearchInput"),i=document.getElementById("departmentFilter"),W=document.getElementById("editInstructorModal"),R=new bootstrap.Modal(W),H=document.getElementById("editFirstNameInput"),q=document.getElementById("editLastNameInput"),O=document.getElementById("editDepartmentInput"),V=document.getElementById("editCodeInput"),U=document.getElementById("editExtensionInput"),_=document.getElementById("editAlternatePhoneInput"),g=document.getElementById("editInstructorError"),X=document.getElementById("saveEditInstructorBtn"),Y=document.getElementById("deleteInstructorModal"),j=new bootstrap.Modal(Y),Z=document.getElementById("deleteInstructorMessage"),ee=document.getElementById("confirmDeleteInstructorBtn"),d=[],m=null,p=null;function z(t){return`${t.lastName||""}, ${t.firstName||""}`.trim()}function te(t){return t.createdAtMs&&Date.now()-t.createdAtMs<=1728e5}function y(){E.innerHTML="";let t=F.value.trim().toLowerCase(),n=i.value,o=d.filter(e=>{let a=[e.firstName,e.lastName,e.department,e.code,e.extension,e.alternatePhone].join(" ").toLowerCase().includes(t),c=!n||e.department===n;return a&&c});if(Q.textContent=`${o.length} ${o.length===1?"instructor":"instructors"}`,!o.length){E.innerHTML='<div class="empty-state">No instructors found.</div>';return}o.forEach(e=>{let r=document.createElement("div");r.className="resource-item",r.innerHTML=`
      <div class="resource-main">
        <div class="resource-title-row">
          <div class="resource-title">
            ${s(z(e))}
          </div>

          ${e.pinned?'<span class="resource-pin-badge">\u{1F4CC} Pinned</span>':""}

          ${te(e)?'<span class="resource-new-badge">New</span>':""}
        </div>

        <div class="resource-meta">
          ${s(e.department||"No department")}${e.code?` \u2022 ${s(e.code)}`:""}
        </div>

        <div class="resource-description">
          <strong>Extension:</strong> ${s(e.extension||"-")}
          ${e.alternatePhone?`<br><strong>Alternate Phone:</strong> ${s(e.alternatePhone)}`:""}
          ${e.updatedAt?`<br><span class="resource-meta">Last edited ${s(e.updatedAt)}</span>`:""}
        </div>
      </div>

      <div class="resource-actions">
        <button
          class="resource-edit-btn"
          onclick="toggleInstructorPin('${e.id}')"
        >
          ${e.pinned?"Unpin":"Pin"}
        </button>

        <button
          class="resource-edit-btn"
          onclick="openEditInstructorModal('${e.id}')"
        >
          Edit
        </button>

        <button
          class="resource-delete-btn"
          onclick="openDeleteInstructorModal('${e.id}')"
        >
          Delete
        </button>
      </div>
    `,E.appendChild(r)})}function ne(){let t=i.value,n=[...new Set(d.map(o=>o.department).filter(Boolean).sort())];i.innerHTML='<option value="">All Departments</option>',n.forEach(o=>{let e=document.createElement("option");e.value=o,e.textContent=o,i.appendChild(e)}),i.value=n.includes(t)?t:""}async function oe(){let t=x.value.trim(),n=D.value.trim(),o=P.value.trim(),e=A.value.trim(),r=S.value.trim(),a=k.value.trim();if(f.textContent="",!t||!n||!o){f.textContent="First name, last name, and department are required.";return}let c=w(T),I={id:c.key,firstName:t,lastName:n,department:o,code:e,extension:r,alternatePhone:a,pinned:!1,createdAt:new Date().toLocaleString(),createdAtMs:Date.now()};await N(c,I),x.value="",D.value="",P.value="",A.value="",S.value="",k.value=""}window.toggleInstructorPin=async function(t){let n=d.find(o=>o.id===t);n&&await v(u(l,`instructors/${t}`),{pinned:!n.pinned})};window.openEditInstructorModal=async function(t){let n=d.find(o=>o.id===t);n&&(m=t,g.textContent="",H.value=n.firstName||"",q.value=n.lastName||"",O.value=n.department||"",V.value=n.code||"",U.value=n.extension||"",_.value=n.alternatePhone||"",R.show())};X.addEventListener("click",async()=>{if(!d.find(I=>I.id===m))return;let n=H.value.trim(),o=q.value.trim(),e=O.value.trim(),r=V.value.trim(),a=U.value.trim(),c=_.value.trim();if(g.textContent="",!n||!o||!e){g.textContent="First name, last name, and department are required.";return}await v(u(l,`instructors/${m}`),{firstName:n,lastName:o,department:e,code:r,extension:a,alternatePhone:c,updatedAt:new Date().toLocaleString(),updatedAtMs:Date.now()}),R.hide(),m=null});window.openDeleteInstructorModal=async function(t){let n=d.find(o=>o.id===t);n&&(p=t,Z.textContent=`Delete instructor "${s(z(n))}"?`,j.show())};ee.addEventListener("click",async()=>{p&&(await b(u(l,`instructors/${p}`)),j.hide(),p=null)});K.addEventListener("click",t=>M(t.currentTarget,oe,f));F.addEventListener("input",y);i.addEventListener("change",y);h(T,t=>{let n=t.val()||{};d=L(t).sort((o,e)=>{if((o.pinned||!1)!==(e.pinned||!1))return(e.pinned||!1)-(o.pinned||!1);let r=(o.lastName||"").toLowerCase(),a=(e.lastName||"").toLowerCase();return r.localeCompare(a)}),ne(),y()});async function re(){try{let t=C;document.querySelectorAll(".app-version").forEach(n=>{n.textContent=t})}catch(t){console.error("Unable to load version.",t)}}re();var se=document.getElementById("sidebarToggleBtn"),ae=document.getElementById("sidebarCloseBtn"),G=document.getElementById("appSidebar"),B=document.getElementById("sidebarOverlay");function de(){G.classList.add("open"),B.classList.add("show")}function J(){G.classList.remove("open"),B.classList.remove("show")}se?.addEventListener("click",de);ae?.addEventListener("click",J);B?.addEventListener("click",J);
