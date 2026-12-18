const loginBtn = document.getElementById("loginBtn");
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");

loginBtn.addEventListener("click" ,function(){

    const savedUser = JSON.parse(localStorage.getItem("userData"));

    console.log(savedUser);

    if(savedUser === null){
        alert("Please Register First");
     }else if(savedUser.email !== loginEmail.value){
        alert("You have entered the wrong email");
    }else if(savedUser.password !==loginPassword.value){
        alert("You have entered the wrong Password");
    }else{
        window.location.href = "feed.html";
    }

})