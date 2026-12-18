const registerBtn = document.getElementById("registerBtn");
const fullName = document.getElementById("fullName");
const email = document.getElementById("email");
const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirmPassword");
const specialCharRegex = /[!@#$%^&*(),.?":{}|<>]/;
const uppercaseRegex = /[A-Z]/;
const lowercaseRegex = /[a-z]/;
const numberRegex = /\d/;

registerBtn.addEventListener("click", function(){
    if(fullName.value === ""){
        alert("Please Enter you Name");
    }else if(email.value ===""){
        alert("Please enter your Email");
    }else if(!email.value.includes("@")||!email.value.includes(".")){
        alert("Please Enter a Valid Email");
    }else if(password.value ===""){
        alert("Please enter your Password");
    }else if(password.value.length < 8){
        alert("Password is too short(Minimum 8 Characters)");
    }else if(!uppercaseRegex.test(password.value)||!lowercaseRegex.test(password.value)||!numberRegex.test(password.value)||(!specialCharRegex.test(password.value))){
        alert("Password should include:\nUpperCase Letters\nLowerCase Letters\nDigits &\nSpecial Characters");
    }else if(confirmPassword.value === ""){
        alert("Please confirm your Password");
    }else if(password.value !==confirmPassword.value){
        alert("Passwords Don't Match");
    }else{
        const user={
        fullName: fullName.value,
        email: email.value,
        password: password.value
        }
    localStorage.setItem('userData', JSON.stringify(user));

        window.location.href = "login.html";
    }

   
    
});






