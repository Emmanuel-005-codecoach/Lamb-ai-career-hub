const savedUser = JSON.parse(localStorage.getItem("userData"));
const welcomeMessage = document.getElementById("welcomeMessage");
welcomeMessage.innerHTML="Welcome Back "+savedUser.fullName.split(" ")[0]+"👋";


const postBtn = document.getElementById("postBtn");
const postInput = document.getElementById("postInput");
const postContainer = document.getElementById("postContainer");

postBtn.addEventListener("click",function(){
  const post = `<div class="card mt-3">
                     <div class="card-body">
                            ${postInput.value}
                     </div>
                 </div>`

    if(postInput.value===""){
        alert("Hey Just express whats on your Mind!!")
        return;
    }

    postContainer.innerHTML= postContainer.innerHTML+post;

    postInput.value="";
})


