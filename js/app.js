var mapContainer = document.getElementById('map'); //지도를 담을 영역의 DOM 레퍼런스
var mapOptions = { //지도를 생성할 때 필요한 기본 옵션
	center: new kakao.maps.LatLng(37.563685889, 126.975584404), //지도의 중심좌표.
	level: 3 //지도의 레벨(확대, 축소 정도)
};

// HTML5의 geolocation으로 사용할 수 있는지 확인
if (navigator.geolocation) {
	// GeoLocation을 이용해서 접속 위치를 얻어옴
	navigator.geolocation.getCurrentPosition(function (position) {
		var lat = position.coords.latitude; // 위도
		var lon = position.coords.longitude; // 경도

		var locPosition = new kakao.maps.LatLng(lat, lon); // 마커가 표시될 위치를 geolocation으로 얻어온 좌표로 생성

		var content = '<div class="my-location-circle"></div>';

		// 커스텀 오버레이를 생성합니다
		var customOverlay = new kakao.maps.CustomOverlay({
			map: map,
			position: locPosition,
			content: content,
			yAnchor: 1 // 마커의 위치를 조정 (중심 잡기)
		});

		// 지도 중심을 내 위치로 이동
		map.setCenter(locPosition);
	});
}

// 토큰 확인
const token = localStorage.getItem('accessToken');
const authBox = document.getElementById('auth-btn-box');

if (token) {
	document.getElementById('register-btn').style.display = 'inline-block';

	// 로그인 상태라면
	authBox.innerHTML = `
		<span>환영합니다!</span>
		<button onclick="logout()" style="padding:5px 10px;">로그아웃</button>
	`;
} else {
	authBox.innerHTML = `
            <a href="login.html" style="color:black; text-decoration:none;">로그인</a>
        `;
}

function logout() {
	localStorage.removeItem('accessToken');
	alert('로그아웃 되었습니다.');
	window.location.reload();
}

// 1. 지도 생성 및 객체 리턴
var map = new kakao.maps.Map(mapContainer, mapOptions);

// 2. 백엔드에서 맛집 데이터 가져오기
async function fetchStores() {
	try {
		const response = await fetch('http://localhost:8080/api/v1/stores');
		if (!response.ok) {
			throw new Error('데이터 불러오기 실패');
		}

		const stores = await response.json();
		displayMarkers(stores);
	} catch (error) {
		console.error('Error: ', error);
	}
}

// 마커 찍기
function displayMarkers(stores) {
	stores.forEach(store => {
		// 마커 생성
		const marker = new kakao.maps.Marker({
			map: map,
			position: new kakao.maps.LatLng(store.latitude, store.longitude),
			title: store.name
		});

		kakao.maps.event.addListener(marker, 'click', function () {
			showPanel(store);
		});
	});
}

// 3. 사이드 패널에 가게 정보 및 리뷰 보여주기
let currentStoreId = null;

async function showPanel(store) {
	currentStoreId = store.id;

	document.getElementById('info-panel').classList.remove('hidden');
	document.getElementById('panel-name').innerText = store.name;
	document.getElementById('panel-avg').innerText = `⭐ ${store.avgRating ? store.avgRating.toFixed(1) : 0.0}`;
	document.getElementById('panel-address').innerText = store.address;

	loadReviews(store.id);
}

function closePanel() {
	document.getElementById('info-panel').classList.add('hidden');
}

// 평점 갱신을 위한 가게 정보 리로드 함수
async function updateStoreInfo(storeId) {
	try {
		// 1. 백엔드에서 최신 가게 정보 가져오기 (평균 별점이 갱신된 상태)
		const res = await fetch(`http://localhost:8080/api/v1/stores/${storeId}`);

		if (res.ok) {
			const store = await res.json();
			// 2. 패널의 평점 텍스트 업데이트
			document.getElementById('panel-avg').innerText = `⭐ ${store.avgRating ? store.avgRating.toFixed(1) : '0.0'}`;

			// (선택사항) 가게 이름이나 주소도 혹시 모르니 같이 갱신
			document.getElementById('panel-name').innerText = store.name;
			document.getElementById('panel-address').innerText = store.address;
		}
	} catch (e) {
		console.error("평점 갱신 실패", e);
	}
}

// 리뷰 목록 불러오기
async function loadReviews(storeId) {
	const response = await fetch(`http://localhost:8080/api/v1/reviews/${storeId}`);
	const reviews = await response.json();

	const reviewList = document.getElementById('review-list');
	reviewList.innerText = ''; // 기존 리뷰 내용 지우기 (초기화)

	if (reviews.length == 0) {
		reviewList.innerHTML = '<p>아직 작성된 리뷰가 없습니다.</p>';
	} else {
		reviews.forEach(review => {
			reviewList.innerHTML += `
				<div class="review-item>
					<div class="review-writer">${review.nickname} <span class="review-rating">⭐${review.rating}</span></div>
					<div>${review.comment}</div>
				</div>
			`;
		});
	}
}

// 리뷰 작성 모달 열기
function openReviewModal() {
	if (!token) {
		alert('로그인이 필요합니다.');
		return;
	}
	document.getElementById('review-modal').classList.remove('hidden');
}

// 리뷰 작성 모달 닫기
function closeReviewModal() {
	document.getElementById('review-modal').classList.add('hidden');
	document.getElementById('review-comment').innerText = '';
}

// 리뷰 등록 기능
async function submitReview() {
	const rating = document.getElementById('review-rating').value;
	const comment = document.getElementById('review-comment').value;

	if (!comment) {
		alert('내용을 입력해주세요.');
		return;
	}

	try {
		const response = await fetch('http://localhost:8080/api/v1/reviews', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Authorization': 'Bearer ' + token
			},
			body: JSON.stringify({
				storeId: currentStoreId,
				rating: parseInt(rating),
				comment: comment
			})
		});

		if (response.ok) {
			alert('리뷰가 등록되었습니다!');
			closeReviewModal();
			loadReviews(currentStoreId); // 등록된 리뷰를 새로고침
			updateStoreInfo(currentStoreId);
		} else {
			alert('리뷰 등록 실패');
		}
	} catch (error) {
		console.log('Error:', error);
		alert('서버에 문제가 발생했습니다.');
	}
}

// 맛집 등록 기능
async function submitStore() {
	const name = document.getElementById('store-name').value;
	const category = document.getElementById('store-category').value;
	const address = document.getElementById('store-address').value;


	if (!token) {
		alert('로그인이 필요합니다.');
		return;
	}

	try {
		const response = await fetch(`http://localhost:8080/api/v1/stores`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Authorization': 'Bearer ' + token
			},
			body: JSON.stringify({ name, category, address })
		});

		if (response.ok) {
			alert("맛집 등록 성공!");
			closeRegisterModal();
			window.location.reload(); // 새로고침으로 마커 다시 불러오기
		} else {
			alert("등록 실패!");
		}
	} catch (error) {
		console.log('Error:', error);
		alert("서버에 문제가 발생했습니다.");
	}
}

// 모달 창 관련 함수
function openRegisterModal() {
	document.getElementById('register-modal').classList.remove('hidden');
}

function closeRegisterModal() {
	document.getElementById('register-modal').classList.add('hidden');
}

fetchStores();