const BASE_URL = 'http://localhost:8080/api/v1/auth';

async function signup() {
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const nickname = document.getElementById('signup-nickname').value;

    console.log("Email:", email);

    if (!email || !password || !nickname) {
        alert('모든 항목을 입력해주세요.');
        return;
    }

    try {
        const response = await fetch(`${BASE_URL}/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, nickname })
        });

        if (response.ok) {
            alert('회원가입 성공! 로그인하세요.');
            toggleForm();
        } else {
            const errorText = await response.text(); // 서버 에러 메시지
            alert('가입 실패:', errorText);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('서버 통신 오류');
    }
}

async function login() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch(`${BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (response.ok) {
            const data = await response.json();

            localStorage.setItem('accessToken', data.accessToken);

            alert('로그인 성공!');
            window.location.href = 'index.html';
        } else {
            alert('로그인 실패: 아이디나 비밀번호를 확인하세요.');
        }
    } catch (error) {
        console.log('Error:', error);
        alert('서버 통신 오류');
    }
}

function toggleForm() {
    document.getElementById('login-box').classList.toggle('hidden');
    document.getElementById('signup-box').classList.toggle('hidden');
}