// State Management
let currentUser = JSON.parse(localStorage.getItem('user'));
let token = localStorage.getItem('token');

// API Configuration
const API_URL = '/api';


// DOM Elements
document.addEventListener('DOMContentLoaded', () => {
    // 1. Initial UI setup
    updateAuthUI();
    initTheme();
    initApp();
    initSearch(); // Initialize search functionality
    initPasswordValidation(); // Initialize password validation dropdown

    // 2. Refresh user data in background if logged in
    if (token && currentUser) {
        refreshUserData();
    }
});

async function refreshUserData() {
    try {
        const userId = currentUser.id || currentUser._id;
        if (!userId) return;

        const res = await fetch(`${API_URL}/users/${userId}`);
        if (res.ok) {
            const latestUser = await res.json();
            localStorage.setItem('user', JSON.stringify(latestUser));
            currentUser = latestUser;
            updateAuthUI(); // Update UI again with fresh data
        }
    } catch (err) {
        console.error('Error refreshing user data:', err);
    }
}

function updateAuthUI() {
    const authOnly = document.querySelectorAll('.auth-only');
    const guestOnly = document.querySelectorAll('.guest-only');

    if (token) {
        authOnly.forEach(el => el.style.display = 'block');
        guestOnly.forEach(el => el.style.display = 'none');

        const myAvatars = document.querySelectorAll('.my-avatar');
        myAvatars.forEach(img => {
            if (currentUser && currentUser.profilePic) {
                img.src = currentUser.profilePic;
            } else {
                img.src = 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
            }
        });

        const currentUsernameEl = document.getElementById('currentUsername');
        if (currentUsernameEl && currentUser) {
            currentUsernameEl.innerText = currentUser.username;
        }
    } else {
        authOnly.forEach(el => el.style.display = 'none');
        guestOnly.forEach(el => el.style.display = 'block');
    }

    // Create Post icon is always visible for logged-in users
    checkCreatePostVisibility();
}

function initApp() {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }

    const profileLinkIds = ['navProfile', 'navProfileLink', 'navProfileMobile'];
    profileLinkIds.forEach(id => {
        const el = document.getElementById(id);
        if (el && currentUser) {
            el.href = `/profile.html?id=${currentUser.id || currentUser._id}`;
        }
    });

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login.html';
        });
    }

    const submitPost = document.getElementById('submitPost');
    if (submitPost) {
        submitPost.addEventListener('click', handleCreatePost);
    }

    const postImageFile = document.getElementById('postImageFile');
    if (postImageFile) {
        postImageFile.addEventListener('change', function (e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (e) {
                    const cropModalEl = document.getElementById('cropModal');
                    const imageEl = document.getElementById('cropperImage') || document.getElementById('imageToCrop');
                    if (cropModalEl && imageEl) {
                        cropModalEl.classList.remove('profile-crop'); // Ensure square/rect for posts
                        imageEl.src = e.target.result;
                        const modal = new bootstrap.Modal(cropModalEl);
                        modal.show();
                    }
                }
                reader.readAsDataURL(file);
            }
        });
    }

    // Init Cropper Logic
    const cropModalEl = document.getElementById('cropModal');
    if (cropModalEl) {
        cropModalEl.addEventListener('shown.bs.modal', function () {
            const image = document.getElementById('cropperImage') || document.getElementById('imageToCrop');
            if (cropper) {
                cropper.destroy();
            }

            // Determine if this is a profile crop or a post crop
            const isProfile = cropModalEl.classList.contains('profile-crop');
            const ratioControls = document.querySelector('.ratio-controls-h');
            const modalTitle = cropModalEl.querySelector('.modal-title');

            if (ratioControls) {
                ratioControls.style.display = isProfile ? 'none' : 'flex';
            }
            if (modalTitle) {
                modalTitle.innerText = isProfile ? 'Adjust Profile Photo' : 'Edit Post Image';
            }

            cropper = new Cropper(image, {
                aspectRatio: isProfile ? 1 : 1, // Default to square for posts too, but changeable
                viewMode: 1,
                dragMode: 'move',
                autoCropArea: 1,
                restore: false,
                guides: !isProfile,
                center: true,
                highlight: false,
                cropBoxMovable: !isProfile,
                cropBoxResizable: !isProfile,
                toggleDragModeOnDblclick: false,
            });
        });

        // Ratio Selectors
        document.querySelectorAll('.ratio-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                if (!cropper) return;
                const ratio = parseFloat(this.dataset.ratio);
                cropper.setAspectRatio(isNaN(ratio) ? NaN : ratio);

                document.querySelectorAll('.ratio-btn').forEach(b => b.classList.remove('active'));
                this.classList.add('active');
            });
        });

        // Zoom Slider
        const cropZoomRange = document.getElementById('cropZoomRange');
        if (cropZoomRange) {
            cropZoomRange.addEventListener('input', (e) => {
                if (cropper) cropper.zoomTo(parseFloat(e.target.value) + 0.1);
            });
        }

        const applyCropBtn = document.getElementById('applyCropBtn');
        if (applyCropBtn) {
            applyCropBtn.addEventListener('click', () => {
                if (!cropper) return;
                cropper.getCroppedCanvas({
                    maxWidth: 1080,
                    maxHeight: 1350
                }).toBlob((blob) => {
                    croppedBlob = blob;
                    const url = URL.createObjectURL(blob);

                    const previewImg = document.getElementById('previewImg');
                    const imagePreview = document.getElementById('imagePreview');

                    if (previewImg) previewImg.src = url;
                    if (imagePreview) imagePreview.classList.remove('d-none');

                    // If profile side
                    const editProfilePreview = document.getElementById('editProfilePreview');
                    if (editProfilePreview && cropModalEl.classList.contains('profile-crop')) {
                        editProfilePreview.src = url;
                    }

                    const modal = bootstrap.Modal.getInstance(cropModalEl);
                    if (modal) modal.hide();
                }, 'image/jpeg', 0.9);
            });
        }
    }

    const postContent = document.getElementById('postContent');
    if (postContent) {
        postContent.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleCreatePost();
            }
        });
    }

    const editPostImageFile = document.getElementById('editPostImageFile');
    if (editPostImageFile) {
        editPostImageFile.addEventListener('change', function (e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (e) {
                    const img = document.getElementById('editPreviewImg');
                    img.src = e.target.result;
                    img.style.filter = 'none';
                    img.style.opacity = '1';
                }
                reader.readAsDataURL(file);
            }
        });
    }

    const toggleImageBtn = document.getElementById('toggleImageInput');
    if (toggleImageBtn) {
        toggleImageBtn.addEventListener('click', () => {
            document.getElementById('imageInputContainer').classList.toggle('d-none');
        });
    }

    if (document.getElementById('postFeed')) {
        loadFeed();
    }

    if (document.getElementById('profileUsername')) {
        loadProfile();

        // Profile Edit Listeners (Instagram Style Cropping)
        const profilePicFile = document.getElementById('profilePicFile');
        const cropModalEl = document.getElementById('cropModal');
        const imageToCrop = document.getElementById('imageToCrop');
        const cropDoneBtn = document.getElementById('cropDoneBtn');
        let profileCropper;

        if (profilePicFile) {
            profilePicFile.addEventListener('change', function (e) {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = function (e) {
                        imageToCrop.src = e.target.result;
                        cropModalEl.classList.add('profile-crop'); // Add profile specific styling
                        const cropModal = new bootstrap.Modal(cropModalEl);
                        cropModal.show();

                        // Initialize Cropper when modal is shown
                        cropModalEl.addEventListener('shown.bs.modal', function () {
                            if (profileCropper) profileCropper.destroy();
                            profileCropper = new Cropper(imageToCrop, {
                                aspectRatio: 1,
                                viewMode: 1,
                                dragMode: 'move',
                                guides: false,
                                center: true,
                                highlight: false,
                                cropBoxMovable: true,
                                cropBoxResizable: false,
                                toggleDragModeOnDblclick: false,
                            });
                        }, { once: true });
                    }
                    reader.readAsDataURL(file);
                }
            });
        }

        // The cropDoneBtn logic is now handled by the general applyCropBtn
        // but we need to ensure the profile preview is updated correctly.
        // The applyCropBtn already has the logic for `editProfilePreview`
        // when `cropModalEl.classList.contains('profile-crop')` is true.
        // So, we can remove the specific cropDoneBtn listener.

        const saveProfileBtn = document.getElementById('saveProfileBtn');
        if (saveProfileBtn) {
            saveProfileBtn.addEventListener('click', handleSaveProfile);
        }

        const confirmDeleteAccountBtn = document.getElementById('confirmDeleteAccountBtn');
        if (confirmDeleteAccountBtn) {
            confirmDeleteAccountBtn.addEventListener('click', handleAccountDeletion);
        }

    }

    const mobileSearch = document.getElementById('mobileSearch');
    if (mobileSearch) {
        mobileSearch.onmousedown = (e) => e.preventDefault();
        mobileSearch.onclick = (e) => {
            e.preventDefault();
            Toast.info('Search feature coming soon!');
        };
    }

    // 4. Handle '#create' hash to open modal (Mobile Navigation Support)
    const handleHash = () => {
        if (window.location.hash === '#create') {
            const createModalEl = document.getElementById('createPostModal');
            if (createModalEl) {
                const modal = new bootstrap.Modal(createModalEl);
                modal.show();
                // Clear hash after showing
                window.location.hash = '';
            }
        }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);

    // 5. Create Post Icon - Always Visible
    checkCreatePostVisibility();
}

/**
 * Placeholder function - Create Post icon is always visible for logged-in users.
 * No conditional hiding based on route or profile page.
 */
function checkCreatePostVisibility() {
    // Icon is always visible - no action needed
}

// Authentication Handlers
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (res.ok && data.token) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            localStorage.setItem('user', JSON.stringify(data.user));
            Toast.success('Login successful!');
            setTimeout(() => window.location.href = '/', 1000);
        } else {
            Toast.error(data.msg || 'Login failed');
        }
    } catch (err) {
        console.error('Login Error:', err);
        Toast.error('Could not connect to server');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('regUsername').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;

    const passwordError = validateStrongPassword(password);
    if (passwordError) {
        return Toast.error(passwordError);
    }

    try {
        const res = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        const data = await res.json();
        if (data.token) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));

            // 🎉 Celebration Effect
            if (typeof confetti === 'function') {
                confetti({
                    particleCount: 150,
                    spread: 70,
                    origin: { y: 0.6 },
                    colors: ['#f09433', '#e6683c', '#dc2743', '#cc2366', '#bc1888']
                });
            }

            Toast.success(`🎉 Welcome to MiniInsta, ${data.user.username}! Your journey starts now.`);

            setTimeout(() => window.location.href = '/', 4000);
        } else {
            Toast.error(data.msg || 'Registration failed');
        }
    } catch (err) {
        console.error(err);
        Toast.error('An error occurred during registration');
    }
}

// Post Handlers
async function handleCreatePost() {
    const btn = document.getElementById('submitPost');
    const content = document.getElementById('postContent').value;
    const fileInput = document.getElementById('postImageFile');

    if (!content && !fileInput.files[0] && !croppedBlob) return;

    const formData = new FormData();
    formData.append('content', content);

    if (croppedBlob) {
        formData.append('image', croppedBlob, 'post.jpg');
    } else if (fileInput.files[0]) {
        formData.append('image', fileInput.files[0]);
    }

    try {
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Sharing...';
        }

        const res = await fetch(`${API_URL}/posts`, {
            method: 'POST',
            headers: {
                'x-auth-token': token
            },
            body: formData
        });
        const post = await res.json();

        // Reset and close modal
        // Reset and close modal
        document.getElementById('postContent').value = '';
        fileInput.value = '';
        document.getElementById('imagePreview').classList.add('d-none');
        document.getElementById('previewImg').src = '';
        croppedBlob = null; // Reset blob

        const modal = bootstrap.Modal.getInstance(document.getElementById('createPostModal'));
        if (modal) modal.hide();

        prependPost(post);
    } catch (err) {
        console.error(err);
        Toast.error('Failed to share post');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerText = 'Share';
        }
    }
}

async function loadFeed() {
    const feed = document.getElementById('postFeed');
    const loader = document.getElementById('loader');
    if (!feed) return;

    // Show empty state instantly for guests if it's a following-based feed
    if (!token && !document.querySelector('.post-card')) {
        if (loader) loader.classList.add('d-none');
        feed.innerHTML = `
            <div class="feed-empty-card">
                <div class="feed-empty-icon">
                    <i class="bi bi-camera"></i>
                </div>
                <h3 class="feed-empty-title">Welcome to MiniInsta</h3>
                <p class="feed-empty-text">Login or start following people to see their photos and videos in your feed!</p>
            </div>`;
    }

    try {
        const res = await fetch(`${API_URL}/posts`, {
            headers: token ? { 'x-auth-token': token } : {}
        });
        if (!res.ok) throw new Error('Failed to fetch posts');
        const posts = await res.json();

        if (loader) loader.classList.add('d-none');

        if (!Array.isArray(posts) || posts.length === 0) {
            feed.innerHTML = `
                <div class="feed-empty-card">
                    <div class="feed-empty-icon">
                        <i class="bi bi-clock-history"></i>
                    </div>
                    <h3 class="feed-empty-title">No New Posts</h3>
                    <p class="feed-empty-text">There haven't been any new posts in the last 2 hours. Be the first to share something!</p>
                </div>`;
            return;
        }

        // Render posts
        feed.innerHTML = posts.map(createPostHTML).join('');

        // 3. Handle deep-linking to specific post
        const urlParams = new URLSearchParams(window.location.search);
        const targetPostId = urlParams.get('post');
        if (targetPostId) {
            setTimeout(() => {
                const targetEl = document.getElementById(`post-${targetPostId}`);
                if (targetEl) {
                    targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    targetEl.style.transition = 'box-shadow 0.5s ease';
                    targetEl.style.boxShadow = '0 0 0 3px #0095f6';
                    setTimeout(() => targetEl.style.boxShadow = 'none', 2000);
                }
            }, 500);
        }
    } catch (err) {
        console.error(err);
        if (loader) loader.classList.add('d-none');
        if (feed.innerHTML === '' || feed.contains(loader)) {
            feed.innerHTML = `<div class="p-5 text-center text-muted">No posts found or connection error.</div>`;
        }
    }
}

function createPostHTML(post) {
    if (!post || !post.user) return '';
    const isLiked = post.likes.includes(currentUser?.id || currentUser?._id);
    const canEdit = currentUser?.id === post.user._id || currentUser?._id === post.user._id;

    const postDate = new Date(post.createdAt);
    const timeAgo = getTimeAgo(postDate);

    return `
        <div class="card post-card fade-in" id="post-${post._id}">
            <!-- Header -->
            <div class="post-header d-flex justify-content-between align-items-center">
                <div class="d-flex align-items-center">
                    <img src="${post.user.profilePic || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'}" 
                         class="rounded-circle me-3 profile-img" 
                         width="32" height="32"
                         style="cursor:pointer; object-fit: cover;" 
                         onclick="window.location.href='/profile.html?id=${post.user._id}'">
                    <a href="/profile.html?id=${post.user._id}" class="username text-decoration-none fw-bold" style="font-size: 14px; color: var(--text-main);">
                        ${post.user.username || 'Anonymous'}
                    </a>
                </div>
                ${canEdit ? `
                    <div class="dropdown">
                        <button class="btn btn-link p-0 border-0 shadow-none" data-bs-toggle="dropdown" style="color: var(--icon-color);">
                            <i class="bi bi-three-dots"></i>
                        </button>
                        <ul class="dropdown-menu dropdown-menu-end shadow-sm border">
                            <li><a class="dropdown-item" href="#" onclick="openEditModal('${post._id}', '${post.content.replace(/'/g, "\\'")}', '${post.image}')">Edit</a></li>
                            <li><a class="dropdown-item text-danger" href="#" onclick="deletePost('${post._id}')">Delete</a></li>
                        </ul>
                    </div>
                ` : ''}
            </div>

            <!-- Image Container -->
            ${post.image ? `
                <div class="post-image-container">
                    <img src="${post.image}" class="post-image" alt="Post content" ondoubleclick="toggleLike('${post._id}')">
                </div>
            ` : `<div class="p-4 border-top border-bottom bg-light text-center">${post.content}</div>`}

            <!-- Footer Area -->
            <div class="post-footer">
                <div class="post-actions d-flex align-items-center gap-3 py-2 px-3">
                    <i class="bi ${isLiked ? 'bi-heart-fill text-danger' : 'bi-heart'}" style="cursor:pointer; font-size: 1.5rem; color: ${isLiked ? '#ed4956' : 'var(--icon-color)'};" onclick="toggleLike('${post._id}')"></i>
                    <i class="bi bi-chat" style="cursor:pointer; font-size: 1.5rem; color: var(--icon-color);" onclick="loadComments('${post._id}')"></i>
                    <i class="bi bi-send ms-auto" style="cursor:pointer; font-size: 1.5rem; color: var(--icon-color);" onclick="openShareModal('${post._id}')"></i>
                </div>
                
                <div class="post-likes-count px-3 mb-1">
                    <span class="fw-bold" style="font-size: 14px;">${post.likes.length} likes</span>
                </div>

                <div class="post-caption px-3 mb-1" style="font-size: 14px;">
                    <a href="/profile.html?id=${post.user._id}" class="fw-bold text-decoration-none me-1" style="color: var(--text-main);">${post.user.username}</a>
                    <span>${post.content}</span>
                </div>

                <div class="view-comments-link" id="view-all-link-${post._id}" 
                     style="display: ${post.commentCount > 0 ? 'block' : 'none'};" 
                     onclick="loadComments('${post._id}')">
                    ${post.commentCount === 1 ? 'View 1 comment' : `View all ${post.commentCount} comments`}
                </div>

                <div id="comments-${post._id}" class="comments-section">
                    <div class="comment-list px-3 py-1"></div>
                    <div class="comment-input-container">
                        <input type="text" class="form-control border-0 bg-transparent p-0" 
                               style="font-size: 14px; box-shadow: none; color: var(--text-main);" 
                               placeholder="Add a comment..." 
                               onkeypress="if(event.key==='Enter') { addComment('${post._id}', this.value); this.value=''; }">
                    </div>
                </div>

                <div class="post-date px-3 pb-3" style="font-size: 10px; color: var(--text-muted); text-transform: uppercase;">
                    ${timeAgo}
                </div>
            </div>
        </div>
    `;
}

function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return "just now";
}

// Separate function to update comment count
async function updateCommentCount(postId) {
    try {
        const res = await fetch(`${API_URL}/posts/${postId}/comments`);
        const comments = await res.json();

        const viewAllLink = document.getElementById(`view-all-link-${postId}`);
        if (viewAllLink) {
            if (comments.length === 0) {
                viewAllLink.style.display = 'none';
            } else {
                viewAllLink.style.display = 'block';
                if (comments.length === 1) {
                    viewAllLink.innerText = 'View 1 comment';
                } else {
                    viewAllLink.innerText = `View all ${comments.length} comments`;
                }
            }
        }

        // For summary element if it exists
        const countSummaryEl = document.getElementById(`comment-count-summary-${postId}`);
        if (countSummaryEl) countSummaryEl.innerText = comments.length;

        // For grid overlay count if it exists
        const gridCommentEl = document.getElementById(`comment-count-grid-${postId}`);
        if (gridCommentEl) gridCommentEl.innerText = comments.length;

        return comments;
    } catch (err) {
        console.error(err);
        return [];
    }
}

function prependPost(post) {
    if (!post) return;

    // Ensure user data is present for immediate rendering
    if (post && (!post.user || typeof post.user === 'string')) {
        post.user = currentUser;
    }

    // 1. Handle Home Feed
    const homeFeed = document.getElementById('postFeed');
    if (homeFeed) {
        // Aggressively remove any empty states/loaders
        const emptyStateSelectors = ['.feed-empty-card', '.text-muted.p-5', '#loader'];
        emptyStateSelectors.forEach(sel => {
            const el = homeFeed.querySelector(sel);
            if (el) el.remove();
        });

        // Final check: if feed only contains text or loaders, clear it
        if (!homeFeed.querySelector('.post-card')) {
            homeFeed.innerHTML = '';
        }

        const postHTML = createPostHTML(post);
        if (postHTML) {
            homeFeed.insertAdjacentHTML('afterbegin', postHTML);
        } else {
            loadFeed(); // Fallback if HTML fails
        }
    }

    // 2. Handle Profile Page Feed
    const profileFeed = document.getElementById('userPosts');
    if (profileFeed) {
        const urlParams = new URLSearchParams(window.location.search);
        const profileUserId = urlParams.get('id') || currentUser?._id || currentUser?.id;
        const postUserId = post.user?._id || post.user;

        if (profileUserId === postUserId) {
            const emptySelectors = ['.feed-empty-card', '.col-12.text-center.py-5'];
            emptySelectors.forEach(sel => {
                const el = profileFeed.querySelector(sel);
                if (el) el.remove();
            });

            if (!profileFeed.querySelector('.grid-post-item')) {
                profileFeed.innerHTML = '';
            }

            const gridHTML = `
                <div class="grid-post-item ratio ratio-1x1 bg-light d-flex align-items-center justify-content-center" onclick="openPostModal('${post._id}')">
                    ${post.image ?
                    `<img src="${post.image}" class="w-100 h-100 object-fit-cover">` :
                    `<div class="p-3 text-center d-flex flex-column align-items-center justify-content-center h-100 w-100">
                            <p class="small mb-0 text-truncate" style="max-width: 90%; font-size: 12px;">${post.content}</p>
                         </div>`
                }
                    <div class="grid-post-overlay">
                        <span><i class="bi bi-heart-fill"></i> 0</span>
                        <span><i class="bi bi-chat-fill"></i> 0</span>
                    </div>
                </div>`;
            profileFeed.insertAdjacentHTML('afterbegin', gridHTML);

            const postCountEls = [document.getElementById('postCount'), document.getElementById('postCountMobile')];
            postCountEls.forEach(el => {
                if (el) el.innerText = parseInt(el.innerText || '0') + 1;
            });
        }
    }

    updateCommentCount(post._id);
}


// Like functionality
async function toggleLike(postId) {
    if (!token) return Toast.error('Please login to like posts');
    try {
        const res = await fetch(`${API_URL}/posts/${postId}/like`, {
            method: 'POST',
            headers: { 'x-auth-token': token }
        });
        const likes = await res.json();

        // Update like UI locally without full reload
        const postCard = document.getElementById(`post-${postId}`);
        if (postCard) {
            const likeIcon = postCard.querySelector('.post-actions .bi-heart, .post-actions .bi-heart-fill');
            const likeCount = postCard.querySelector('.post-likes-count span');
            if (likeCount) likeCount.innerText = `${likes.length} ${likes.length === 1 ? 'like' : 'likes'}`;
            if (likeIcon) {
                if (likes.includes(currentUser?.id || currentUser?._id)) {
                    likeIcon.className = 'bi bi-heart-fill text-danger';
                } else {
                    likeIcon.className = 'bi bi-heart';
                    likeIcon.style.color = 'var(--icon-color)';
                }
            }
        }

        // Update Modal UI if open
        const modalEl = document.getElementById('postDetailModal');
        if (modalEl && modalEl.classList.contains('show')) {
            const modalLikes = modalEl.querySelector('.post-detail-likes');
            const modalHeart = modalEl.querySelector('.post-detail-actions-icons .bi-heart, .post-detail-actions-icons .bi-heart-fill');

            if (modalLikes) modalLikes.innerText = `${likes.length} ${likes.length === 1 ? 'like' : 'likes'}`;
            if (modalHeart) {
                if (likes.includes(currentUser?.id || currentUser?._id)) {
                    modalHeart.className = 'bi bi-heart-fill text-danger';
                } else {
                    modalHeart.className = 'bi bi-heart';
                }
            }
        }
    } catch (err) {
        console.error(err);
    }
}

// Comment functionality
async function loadComments(postId, forceOpen = false) {
    const container = document.getElementById(`comments-${postId}`);
    if (forceOpen) {
        container.classList.add('show');
    } else {
        container.classList.toggle('show');
    }

    if (!container.classList.contains('show')) return;

    try {
        const comments = await updateCommentCount(postId);
        const list = container.querySelector('.comment-list');
        list.innerHTML = comments.map(c => `
            <div class="comment-item d-flex justify-content-between align-items-center">
                <div>
                    <strong>${c.user.username}:</strong> ${c.content}
                </div>
                ${(currentUser?.id === c.user._id || currentUser?._id === c.user._id) ? `
                    <button class="btn btn-sm text-danger p-0" onclick="deleteComment('${postId}', '${c._id}')">
                        <i class="bi bi-trash"></i>
                    </button>
                ` : ''}
            </div>
        `).join('');
    } catch (err) {
        console.error(err);
    }
}

async function addComment(postId, content) {
    if (!token) return Toast.error('Please login to comment');
    if (!content.trim()) return;
    try {
        await fetch(`${API_URL}/posts/${postId}/comment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-auth-token': token
            },
            body: JSON.stringify({ content })
        });
        updateCommentCount(postId); // Update count instantly
        loadComments(postId, true); // Refresh comments and ensure it stays open
    } catch (err) {
        console.error(err);
    }
}

async function deleteComment(postId, commentId) {
    try {
        await fetch(`${API_URL}/posts/comment/${commentId}`, {
            method: 'DELETE',
            headers: { 'x-auth-token': token }
        });
        updateCommentCount(postId);
        loadComments(postId, true);
    } catch (err) {
        console.error(err);
    }
}

// 🗑️ Unified Delete Post (Instant UI Feedback)
async function deletePost(postId) {

    try {
        const res = await fetch(`${API_URL}/posts/${postId}`, {
            method: 'DELETE',
            headers: { 'x-auth-token': token }
        });

        if (!res.ok) throw new Error('Failed to delete post');

        // Instant UI Removal
        const feedPost = document.getElementById(`post-${postId}`);
        if (feedPost) {
            feedPost.style.opacity = '0';
            feedPost.style.transform = 'scale(0.9)';
            setTimeout(() => feedPost.remove(), 300);
        }

        const gridPost = document.getElementById(`grid-post-${postId}`);
        if (gridPost) {
            gridPost.style.opacity = '0';
            gridPost.style.transform = 'scale(0.8)';
            setTimeout(() => gridPost.remove(), 300);
        }

        // Update stats if on profile
        const postCountEl = document.getElementById('postCount');
        const postCountMobileEl = document.getElementById('postCountMobile');
        if (postCountEl) {
            const currentCount = parseInt(postCountEl.innerText) || 0;
            postCountEl.innerText = Math.max(0, currentCount - 1);
        }
        if (postCountMobileEl) {
            const currentCount = parseInt(postCountMobileEl.innerText) || 0;
            postCountMobileEl.innerText = Math.max(0, currentCount - 1);
        }

        // Close modal if open
        const modalEl = document.getElementById('postDetailModal');
        if (modalEl) {
            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) modal.hide();
        }



    } catch (err) {
        console.error('Delete error:', err);
        Toast.error('Error deleting post');
    }
}

// Profile Loader
async function loadProfile() {
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('id') || (currentUser ? (currentUser.id || currentUser._id) : null);
    if (!userId) return;

    try {
        const res = await fetch(`${API_URL}/users/${userId}`);
        if (!res.ok) throw new Error('User not found');
        const user = await res.json();

        document.getElementById('profilePic').src = user.profilePic || 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
        document.getElementById('profileUsername').innerText = user.username;
        document.getElementById('profileBio').innerText = user.bio || '';

        // Desktop Stats
        if (document.getElementById('followerCount')) document.getElementById('followerCount').innerText = user.followers.length;
        if (document.getElementById('followingCount')) document.getElementById('followingCount').innerText = user.following.length;

        // Mobile Stats
        if (document.getElementById('followerCountMobile')) document.getElementById('followerCountMobile').innerText = user.followers.length;
        if (document.getElementById('followingCountMobile')) document.getElementById('followingCountMobile').innerText = user.following.length;

        const actions = document.getElementById('profileActions');
        const currentUserId = currentUser?.id || currentUser?._id;
        if (currentUserId === userId) {
            actions.innerHTML = `<button class="btn btn-ig-secondary" onclick="openEditProfileModal()">Edit profile</button>`;
        } else if (token) {
            const isFollowing = user.followers.some(f => (f._id || f.id || f) === currentUserId);
            actions.innerHTML = `
                <div class="d-flex gap-2">
                    <button class="btn btn-sm px-3 fw-bold ${isFollowing ? 'btn-ig-secondary' : 'btn-primary'}" onclick="toggleFollow('${user._id}')">
                        ${isFollowing ? 'Following' : 'Follow'}
                    </button>
                    <button class="btn btn-ig-secondary btn-sm px-3 fw-bold" onclick="window.location.href='/chat.html?user=${user._id}'">
                        Message
                    </button>
                </div>
            `;
        }

        loadUserPosts(userId);
    } catch (err) {
        console.error(err);
    }
}

async function loadUserPosts(userId) {
    try {
        const res = await fetch(`${API_URL}/posts/user/${userId}`, {
            headers: token ? { 'x-auth-token': token } : {}
        });
        if (!res.ok) throw new Error('Failed to load user posts');
        const posts = await res.json();
        const container = document.getElementById('userPosts');
        if (!container) return;

        // Update post counts
        if (document.getElementById('postCount')) document.getElementById('postCount').innerText = posts.length;
        if (document.getElementById('postCountMobile')) document.getElementById('postCountMobile').innerText = posts.length;

        if (posts.length === 0) {
            container.innerHTML = `
                <div class="grid-empty-state-wrapper" style="grid-column: 1 / -1; width: 100%;">
                    <div class="feed-empty-card" style="margin-top: 0; border: none; background: transparent; padding-top: 0;">
                        <div class="feed-empty-icon">
                            <i class="bi bi-camera"></i>
                        </div>
                        <h3 class="feed-empty-title">No Posts Yet</h3>
                        <p class="feed-empty-text">When this user shares photos, they will appear here.</p>
                    </div>
                </div>`;
            return;
        }

        container.innerHTML = posts.map(post => `
            <div id="grid-post-${post._id}" class="grid-post-item ratio ratio-1x1 bg-light d-flex align-items-center justify-content-center" onclick="openPostModal('${post._id}')">
                ${post.image ?
                `<img src="${post.image}" class="w-100 h-100 object-fit-cover">` :
                `<div class="p-3 text-center d-flex flex-column align-items-center justify-content-center h-100 w-100">
                    <p class="small mb-0 text-truncate" style="max-width: 90%; font-size: 12px;">${post.content}</p>
                 </div>`
            }
                <div class="grid-post-overlay">
                    <span><i class="bi bi-heart-fill"></i> ${post.likes.length}</span>
                    <span><i class="bi bi-chat-fill"></i> <span id="comment-count-grid-${post._id}">${post.commentCount || 0}</span></span>
                </div>
            </div>
        `).join('');

    } catch (err) {
        console.error('Error loading user posts:', err);
    }
}

async function openPostModal(postId) {
    const modalEl = document.getElementById('postDetailModal');
    if (!modalEl) {
        window.location.href = `/post.html?id=${postId}`;
        return;
    }

    const contentEl = document.getElementById('postDetailContent');
    contentEl.innerHTML = '<div class="p-5 text-center w-100"><div class="spinner-border text-primary"></div></div>';

    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();

    // Close on click outside (backdrop)
    modalEl.onclick = (e) => {
        if (e.target === modalEl) modal.hide();
    };

    try {
        const res = await fetch(`${API_URL}/posts/${postId}`, {
            headers: token ? { 'x-auth-token': token } : {}
        });
        if (!res.ok) throw new Error('Post not found');
        const post = await res.json();

        const postAuthorId = post.user._id || post.user.id || post.user;
        const currentUserId = currentUser?.id || currentUser?._id;
        const isOwner = postAuthorId === currentUserId;

        contentEl.innerHTML = `
            <div class="post-detail-body-container">
                <!-- Left: Image -->
                <div class="post-detail-image-side">
                    ${post.image ? `
                        <div class="post-detail-image-blur" style="background-image: url('${post.image}')"></div>
                        <img src="${post.image}" alt="Post content">
                    ` : `
                        <div class="text-white p-4 text-center d-flex align-items-center justify-content-center h-100">${post.content}</div>
                    `}
                </div>

                <!-- Right: Info/Comments -->
                <div class="post-detail-info-side">
                    <div class="post-detail-header">
                        <div class="d-flex align-items-center">
                            <img src="${post.user.profilePic || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'}" 
                                 class="rounded-circle me-3" width="32" height="32" style="object-fit:cover;">
                            <div class="d-flex flex-column">
                                <span class="fw-bold" style="font-size: 14px; color: var(--text-main); line-height: 1.2;">${post.user.username}</span>
                                <span class="text-muted" style="font-size: 11px;">${new Date(post.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                            </div>
                        </div>
                        <div class="d-flex gap-3 align-items-center">
                            ${isOwner ? `
                                <button class="btn btn-sm text-danger p-0" onclick="deletePost('${post._id}')">
                                    <i class="bi bi-trash3" style="font-size: 1.1rem;"></i>
                                </button>
                            ` : ''}
                            <button type="button" class="btn-close-custom-modal" data-bs-dismiss="modal">
                                <i class="bi bi-x-lg"></i>
                            </button>
                        </div>
                    </div>

                    <div class="post-detail-comments-scroll">
                        <!-- Caption (Always first, now without redundant profile info) -->
                        <div class="mb-3 px-3">
                            <div style="font-size: 14px; line-height: 1.4; color: var(--text-main);">${post.content}</div>
                        </div>
                        <div id="modalCommentsList" class="px-3">
                            <!-- Comments will be loaded here -->
                        </div>
                    </div>

                    <div class="post-detail-actions">
                        <div class="post-detail-actions-icons">
                            <i class="bi ${post.likes.includes(currentUserId) ? 'bi-heart-fill text-danger' : 'bi-heart'}" onclick="toggleLike('${post._id}')"></i>
                            <i class="bi bi-chat" onclick="document.getElementById('modalCommentInput').focus()"></i>
                            <i class="bi bi-send" onclick="openShareModal('${post._id}')"></i>
                        </div>
                        <div class="post-detail-likes">${post.likes.length} ${post.likes.length === 1 ? 'like' : 'likes'}</div>
                        <div class="post-detail-date">${new Date(post.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                    </div>

                    <div class="post-detail-comment-input-area p-3">
                        <div class="d-flex align-items-center">
                            <input type="text" id="modalCommentInput" class="form-control" 
                                   placeholder="Add a comment..." 
                                   onkeypress="if(event.key==='Enter') submitModalComment('${post._id}')">
                            <button class="btn btn-link text-primary text-decoration-none fw-bold p-0 ms-2" 
                                    onclick="submitModalComment('${post._id}')" style="font-size: 14px;">Post</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        loadModalComments(postId);

    } catch (err) {
        console.error(err);
        contentEl.innerHTML = '<div class="p-5 text-center w-100 text-white">Failed to load post</div>';
    }
}


async function loadModalComments(postId) {
    try {
        const res = await fetch(`${API_URL}/posts/${postId}/comments`);
        const comments = await res.json();
        const list = document.getElementById('modalCommentsList');
        if (!list) return;

        if (comments.length === 0) {
            list.innerHTML = `
                <div class="text-center py-5 opacity-50">
                    <i class="bi bi-chat-dots mb-2 d-inline-block" style="font-size: 2rem;"></i>
                    <div style="font-size: 0.8rem;">No comments yet</div>
                </div>`;
            return;
        }

        list.innerHTML = comments.map(c => `
            <div class="d-flex align-items-start mb-1">
                <img src="${c.user.profilePic || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'}" 
                     class="rounded-circle me-3" width="32" height="32" style="object-fit:cover; cursor:pointer;"
                     onclick="window.location.href='/profile.html?id=${c.user._id}'">
                <div style="font-size: 14px;">
                    <span class="fw-bold me-2" onclick="window.location.href='/profile.html?id=${c.user._id}'" style="cursor:pointer;">${c.user.username}</span>
                    <span style="line-height: 1.4;">${c.content}</span>
                    <div class="text-muted mt-1" style="font-size: 11px;">${getTimeAgo(new Date(c.createdAt))}</div>
                </div>
            </div>
        `).join('');
    } catch (err) { console.error(err); }
}

async function submitModalComment(postId) {
    const input = document.getElementById('modalCommentInput');
    const content = input.value.trim();
    if (!content) return;

    try {
        const res = await fetch(`${API_URL}/posts/${postId}/comment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
            body: JSON.stringify({ content })
        });
        if (res.ok) {
            input.value = '';
            loadModalComments(postId);
            updateCommentCount(postId);
        }
    } catch (err) { console.error(err); }
}

async function toggleFollow(userId) {
    try {
        await fetch(`${API_URL}/users/${userId}/follow`, {
            method: 'POST',
            headers: { 'x-auth-token': token }
        });
        loadProfile();
    } catch (err) {
        console.error(err);
    }
}

// Helper: Open Edit Modal
function openEditModal(postId, content, image) {
    const modal = new bootstrap.Modal(document.getElementById('editPostModal'));
    document.getElementById('editPostContent').value = content;
    document.getElementById('editPreviewImg').src = image || '';

    // Set up save handler
    const saveBtn = document.getElementById('savePostBtn');
    saveBtn.onclick = async () => {
        const newContent = document.getElementById('editPostContent').value;
        const fileInput = document.getElementById('editPostImageFile');
        const formData = new FormData();
        formData.append('content', newContent);
        if (fileInput.files[0]) {
            formData.append('image', fileInput.files[0]);
        }

        try {
            const res = await fetch(`${API_URL}/posts/${postId}`, {
                method: 'PUT',
                headers: { 'x-auth-token': token },
                body: formData
            });
            if (res.ok) {
                window.location.reload();
            }
        } catch (err) {
            console.error(err);
        }
    };

    modal.show();
}




// --- Theme Management ---
function initTheme() {
    const themeToggle = document.getElementById('themeToggle');
    const themeToggleMobile = document.getElementById('themeToggleMobile');

    // Check saved theme or system preference
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    // Apply initial theme
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
        document.body.classList.add('dark-mode');
        updateThemeIcons(true);
    } else {
        document.body.classList.remove('dark-mode');
        updateThemeIcons(false);
    }

    // Event Listeners
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }

    if (themeToggleMobile) {
        themeToggleMobile.addEventListener('click', toggleTheme);
    }
}

function toggleTheme() {
    const isDark = document.body.classList.toggle('dark-mode');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    updateThemeIcons(isDark);
}

function updateThemeIcons(isDark) {
    const toggles = document.querySelectorAll('.theme-toggle-btn');
    if (!toggles) return;

    toggles.forEach(btn => {
        const icon = btn.querySelector('i');
        if (icon) {
            // Reset transforms for animation re-trigger
            icon.style.transition = 'all 0.3s ease';
            icon.style.transform = 'rotate(180deg) scale(0.5)';
            icon.style.opacity = '0';

            setTimeout(() => {
                if (isDark) {
                    icon.className = 'bi bi-sun-fill';
                } else {
                    icon.className = 'bi bi-moon-fill';
                    // Remove inline color to let CSS handle it
                    icon.style.color = '';
                }
                icon.style.transform = 'rotate(0deg) scale(1)';
                icon.style.opacity = '1';
            }, 150);
        }
    });
}


// Show User List (Followers/Following)
async function showUserList(type) {
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('id') || currentUser?._id || currentUser?.id;
    if (!userId) return;

    try {
        const res = await fetch(`${API_URL}/users/${userId}`);
        const user = await res.json();
        const users = user[type]; // 'followers' or 'following'

        const titleEl = document.getElementById('userListTitle');
        const contentEl = document.getElementById('userListContent');

        titleEl.innerText = type.charAt(0).toUpperCase() + type.slice(1);
        contentEl.innerHTML = '';

        if (users.length === 0) {
            contentEl.innerHTML = `<div class="p-4 text-center text-muted">No ${type} yet.</div>`;
        } else {
            users.forEach(u => {
                contentEl.innerHTML += `
                    <div class="list-group-item border-0 d-flex align-items-center justify-content-between p-3">
                        <div class="d-flex align-items-center" style="cursor:pointer" onclick="window.location.href='/profile.html?id=${u._id}';">
                            <img src="${u.profilePic}" class="rounded-circle me-3" width="40" height="40" style="object-fit: cover;">
                            <span class="fw-bold">${u.username}</span>
                        </div>
                        <button class="btn btn-primary btn-sm rounded-pill px-3" onclick="window.location.href='/profile.html?id=${u._id}';">View</button>
                    </div>
                `;
            });
        }

        const modal = new bootstrap.Modal(document.getElementById('userListModal'));
        modal.show();
    } catch (err) {
        console.error(err);
    }
}

// Profile Edit Handlers
function openEditProfileModal() {
    const modal = new bootstrap.Modal(document.getElementById('editProfileModal'));
    document.getElementById('editBio').value = document.getElementById('profileBio').innerText !== 'No bio yet.' ? document.getElementById('profileBio').innerText : '';
    document.getElementById('editUsername').value = document.getElementById('profileUsername').innerText;
    document.getElementById('editProfilePreview').src = document.getElementById('profilePic').src;
    modal.show();
}

async function handleSaveProfile() {
    const btn = document.getElementById('saveProfileBtn');
    const bio = document.getElementById('editBio').value;
    const username = document.getElementById('editUsername').value;
    const fileInput = document.getElementById('profilePicFile');

    const formData = new FormData();
    formData.append('bio', bio);
    formData.append('username', username);

    if (croppedBlob) {
        formData.append('profilePic', croppedBlob, 'profile.jpg');
    } else if (fileInput.files[0]) {
        formData.append('profilePic', fileInput.files[0]);
    }

    try {
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Saving...';
        }

        const res = await fetch(`${API_URL}/users/profile`, {
            method: 'PUT',
            headers: {
                'x-auth-token': token
            },
            body: formData
        });
        const updatedUser = await res.json();

        // Update local storage
        localStorage.setItem('user', JSON.stringify(updatedUser));
        currentUser = updatedUser;

        // Refresh UI
        loadProfile();
        updateAuthUI();

        const modal = bootstrap.Modal.getInstance(document.getElementById('editProfileModal'));
        if (modal) modal.hide();

        // Clear cropped blob for next time
        croppedBlob = null;
        Toast.success('Profile updated successfully!');
    } catch (err) {
        console.error(err);
        Toast.error('Failed to update profile');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerText = 'Save Changes';
        }
    }
}

// Share Functionality
let allFollowers = [];
async function openShareModal(postId) {
    if (!token) return Toast.error('Please login to share posts');

    // Automatically close Post Detail Modal if it's open
    const postDetailModalEl = document.getElementById('postDetailModal');
    if (postDetailModalEl) {
        const postDetailModal = bootstrap.Modal.getInstance(postDetailModalEl);
        if (postDetailModal) postDetailModal.hide();
    }

    const shareModalEl = document.getElementById('shareModal');
    if (!shareModalEl) return;
    const modal = bootstrap.Modal.getOrCreateInstance(shareModalEl);
    const listEl = document.getElementById('shareFollowersList');
    listEl.innerHTML = '<div class="p-4 text-center"><div class="spinner-border spinner-border-sm text-primary"></div></div>';
    modal.show();

    try {
        const userId = currentUser ? (currentUser.id || currentUser._id) : null;
        if (!userId) throw new Error('User context missing');

        const res = await fetch(`${API_URL}/users/${userId}`);
        if (!res.ok) throw new Error('Failed to fetch user followers');

        const user = await res.json();
        allFollowers = user.followers || [];
        renderShareList(postId, allFollowers);

        document.getElementById('shareSearch').oninput = (e) => {
            const term = e.target.value.toLowerCase();
            const filtered = allFollowers.filter(f => f.username.toLowerCase().includes(term));
            renderShareList(postId, filtered);
        };
    } catch (err) {
        console.error(err);
        listEl.innerHTML = '<div class="p-4 text-center text-danger">Failed to load followers</div>';
    }
}

function renderShareList(postId, followers) {
    const listEl = document.getElementById('shareFollowersList');
    if (followers.length === 0) {
        listEl.innerHTML = `<div class="p-5 text-center text-muted small">No followers found</div>`;
        return;
    }

    listEl.innerHTML = followers.map(f => `
        <div class="share-item" onclick="shareWithUser('${postId}', '${f._id || f.id}', '${f.username}')">
            <div class="share-user-info">
                <img src="${f.profilePic || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'}" class="share-user-avatar">
                <span class="share-username">${f.username}</span>
            </div>
            <button class="share-send-btn shadow-sm" id="share-btn-${f._id || f.id}">
                Send
            </button>
        </div>
    `).join('');
}

async function shareWithUser(postId, userId, username) {
    const ev = window.event || event;
    if (ev) ev.stopPropagation();

    const btn = document.getElementById(`share-btn-${userId}`);
    if (!btn || btn.classList.contains('sent')) return;

    btn.innerText = 'Sent';
    btn.classList.add('sent');
    btn.disabled = true;

    try {
        const res = await fetch(`${API_URL}/messages`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-auth-token': token
            },
            body: JSON.stringify({
                receiverId: userId,
                postId: postId,
                text: ''
            })
        });

        if (!res.ok) {
            btn.innerText = 'Error';
            btn.classList.remove('sent');
            btn.disabled = false;
        }
    } catch (err) {
        console.error(err);
        btn.innerText = 'Error';
        btn.classList.remove('sent');
        btn.disabled = false;
    }
}
function togglePasswordVisibility(inputId, iconId) {
    const input = document.getElementById(inputId);
    const icon = document.getElementById(iconId);
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.replace('bi-eye', 'bi-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.replace('bi-eye-slash', 'bi-eye');
    }
}

async function handleAccountDeletion() {
    try {
        const btn = document.getElementById('confirmDeleteAccountBtn');
        if (!btn) return;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Deleting...';

        const res = await fetch(`${API_URL}/users`, {
            method: 'DELETE',
            headers: { 'x-auth-token': token }
        });

        if (res.ok) {


            // Add smooth fade out transition
            document.body.style.transition = 'opacity 1s ease';
            document.body.style.opacity = '0';

            setTimeout(() => {
                localStorage.clear();
                window.location.href = '/';
            }, 1000);
        } else {
            const data = await res.json();
            Toast.error(data.msg || 'Failed to delete account');
            btn.disabled = false;
            btn.innerText = 'Permanently Delete';
        }
    } catch (err) {
        console.error('Account Deletion Error:', err);
        Toast.error('An error occurred');
        const btn = document.getElementById('confirmDeleteAccountBtn');
        if (btn) {
            btn.disabled = false;
            btn.innerText = 'Permanently Delete';
        }
    }
}

// --- Cropper Variables ---
let cropper;
let croppedBlob = null;

// --- Search Functionality ---
function initSearch() {
    const searchInput = document.getElementById('userSearchInput');
    const searchDropdown = document.getElementById('searchDropdown');
    const searchResults = document.getElementById('searchResults');
    let debounceTimer;

    if (!searchInput || !searchDropdown || !searchResults) return;

    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        const query = e.target.value.trim();

        if (!query) {
            searchDropdown.classList.add('d-none');
            return;
        }

        debounceTimer = setTimeout(async () => {
            try {
                const res = await fetch(`${API_URL}/users/profile/search?query=${query}`, {
                    headers: { 'x-auth-token': token }
                });
                const users = await res.json();

                searchResults.innerHTML = '';
                if (users.length > 0) {
                    searchDropdown.classList.remove('d-none');
                    users.forEach(user => {
                        const div = document.createElement('div');
                        div.className = 'search-result-item d-flex align-items-center p-3 border-bottom';
                        div.style.cursor = 'pointer';
                        div.innerHTML = `
                            <img src="${user.profilePic || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'}" 
                                 class="rounded-circle me-3" width="40" height="40" style="object-fit:cover;">
                            <span class="fw-bold text-dark">${user.username}</span>
                        `;
                        div.onclick = () => window.location.href = `/profile.html?id=${user._id}`;
                        div.onmouseover = () => div.style.backgroundColor = '#f8f9fa';
                        div.onmouseout = () => div.style.backgroundColor = 'transparent';
                        searchResults.appendChild(div);
                    });
                } else {
                    searchResults.innerHTML = '<div class="p-3 text-center text-muted small">No users found</div>';
                    searchDropdown.classList.remove('d-none');
                }
            } catch (err) {
                console.error(err);
            }
        }, 300);
    });

    // Hide dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !searchDropdown.contains(e.target)) {
            searchDropdown.classList.add('d-none');
        }
    });
}

// --- Strong Password Validator ---
function validateStrongPassword(password) {
    if (password.length < 6) return "Password must be at least 6 characters";
    if (!/[A-Z]/.test(password)) return "Password must contain at least one uppercase letter";
    if (!/[a-z]/.test(password)) return "Password must contain at least one lowercase letter";
    return null;
}

// --- Password Validation Dropdown Logic ---
function initPasswordValidationOld() {
    const passwordInput = document.getElementById('regPassword');
    const dropdown = document.getElementById('passwordDropdown');

    if (!passwordInput || !dropdown) return;

    const strengthText = document.getElementById('strengthText');
    const strengthBar = document.getElementById('strengthBar');

    // Elements for rules
    const ruleLength = document.querySelector('[data-rule="length"]');
    const ruleUpper = document.querySelector('[data-rule="upper"]');
    const ruleLower = document.querySelector('[data-rule="lower"]');
    const ruleNumber = document.querySelector('[data-rule="number"]');

    function updateRule(element, isValid) {
        if (!element) return 0;
        const icon = element.querySelector('.rule-icon i');
        if (isValid) {
            element.classList.remove('invalid');
            element.classList.add('valid');
            icon.className = 'bi bi-check-circle-fill';
        } else {
            element.classList.remove('valid');
            element.classList.add('invalid');
            icon.className = 'bi bi-x-circle';
        }
        return isValid ? 1 : 0;
    }

    function checkPassword(value) {
        let score = 0;

        // Check rules
        score += updateRule(ruleLength, value.length >= 6);
        score += updateRule(ruleUpper, /[A-Z]/.test(value));
        score += updateRule(ruleLower, /[a-z]/.test(value));
        score += updateRule(ruleNumber, /[0-9]/.test(value));

        // Update Strength Meter
        let strength = 'Weak';
        let colorClass = 'bg-weak';
        let width = '10%';

        if (score === 4) {
            strength = 'Strong';
            colorClass = 'bg-strong';
            width = '100%';
            dropdown.classList.remove('show'); // Auto-hide when strong
        } else {
            if (document.activeElement === passwordInput) {
                dropdown.classList.add('show');
            }

            if (score >= 2) {
                strength = 'Medium';
                colorClass = 'bg-medium';
                width = '60%';
            } else if (score >= 1) {
                width = '30%';
            }
        }

        if (strengthText) {
            strengthText.innerText = strength;
            strengthText.className = 'strength-value';
            strengthText.classList.add(`strength-${strength.toLowerCase()}`);
        }

        if (strengthBar) {
            strengthBar.className = 'strength-bar-fill';
            // Remove old classes to prevent stacking
            strengthBar.classList.remove('bg-weak', 'bg-medium', 'bg-strong');
            strengthBar.classList.add(colorClass);
            strengthBar.style.width = width;
        }
    }

    // Show/Hide Logic
    passwordInput.addEventListener('focus', () => {
        dropdown.classList.add('show');
        checkPassword(passwordInput.value); // Check initial value
    });

    passwordInput.addEventListener('blur', () => {
        dropdown.classList.remove('show');
    });

    passwordInput.addEventListener('input', (e) => {
        checkPassword(e.target.value);
        dropdown.classList.add('show');
    });
}

// --- New Inline Password Validation ---
function initPasswordValidation() {
    const passwordInput = document.getElementById('regPassword');
    const validationBox = document.getElementById('passwordValidationBox');
    const submitBtn = document.getElementById('registerSubmitBtn');

    if (!passwordInput || !validationBox) return;

    const strengthText = document.getElementById('strengthText');
    const strengthBar = document.getElementById('strengthBar');

    const rules = {
        length: { regex: /.{6,}/, element: document.querySelector('[data-rule="length"]') },
        upper: { regex: /[A-Z]/, element: document.querySelector('[data-rule="upper"]') },
        lower: { regex: /[a-z]/, element: document.querySelector('[data-rule="lower"]') }
    };

    function updateRule(rule, isValid) {
        if (!rule || !rule.element) return 0;
        const icon = rule.element.querySelector('i');

        if (isValid) {
            rule.element.classList.remove('text-muted', 'text-danger');
            rule.element.classList.add('text-success');
            icon.className = 'bi bi-check-circle-fill me-2 rule-icon text-success animate-pop';
        } else {
            rule.element.classList.remove('text-success');
            rule.element.classList.add('text-muted');
            icon.className = 'bi bi-circle me-2 rule-icon';
        }
        return isValid ? 1 : 0;
    }

    function checkPassword(value) {
        if (!value) {
            validationBox.style.maxHeight = '0';
            validationBox.style.opacity = '0';
            validationBox.style.marginTop = '0';
            Object.values(rules).forEach(r => updateRule(r, false));
            if (submitBtn) submitBtn.disabled = true;
            return;
        }

        validationBox.style.display = 'block';
        validationBox.style.maxHeight = '200px';
        validationBox.style.opacity = '1';
        validationBox.style.marginTop = '1rem';
        validationBox.style.transition = 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)';

        let validCount = 0;
        for (const key in rules) {
            const isValid = rules[key].regex.test(value);
            validCount += updateRule(rules[key], isValid);
        }

        // Strength UI
        let strength = 'Weak';
        let color = '#ff4d4d';
        let width = '20%';

        if (validCount === 3) {
            strength = 'Strong';
            color = '#00c851';
            width = '100%';
            // Auto hide rules when strong
            setTimeout(() => {
                if (rules.length.regex.test(passwordInput.value) &&
                    rules.upper.regex.test(passwordInput.value) &&
                    rules.lower.regex.test(passwordInput.value)) {
                    validationBox.style.maxHeight = '40px'; // Keep strength bar visible but hide rules
                    const ruleList = validationBox.querySelector('ul');
                    if (ruleList) {
                        ruleList.style.opacity = '0';
                        ruleList.style.pointerEvents = 'none';
                    }
                }
            }, 500);
        } else if (validCount === 2) {
            strength = 'Medium';
            color = '#ffbb33';
            width = '60%';
            const ruleList = validationBox.querySelector('ul');
            if (ruleList) {
                ruleList.style.opacity = '1';
                ruleList.style.pointerEvents = 'all';
            }
        } else {
            const ruleList = validationBox.querySelector('ul');
            if (ruleList) {
                ruleList.style.opacity = '1';
                ruleList.style.pointerEvents = 'all';
            }
        }

        if (strengthText) {
            strengthText.innerText = strength;
            strengthText.style.color = color;
        }
        if (strengthBar) {
            strengthBar.style.width = width;
            strengthBar.style.backgroundColor = color;
            strengthBar.style.boxShadow = `0 0 8px ${color}44`;
        }

        if (submitBtn) submitBtn.disabled = (validCount < 3);
    }

    passwordInput.addEventListener('input', (e) => checkPassword(e.target.value));
    passwordInput.addEventListener('focus', () => { if (passwordInput.value) checkPassword(passwordInput.value); });
}
