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
                    const imageEl = document.getElementById('cropperImage');
                    if (cropModalEl && imageEl) {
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
            const image = document.getElementById('cropperImage');
            if (cropper) {
                cropper.destroy();
            }
            cropper = new Cropper(image, {
                aspectRatio: NaN, // Free crop
                viewMode: 1,
                dragMode: 'move',
                autoCropArea: 0.8,
            });
        });

        // Zoom Slider
        const cropZoomRange = document.getElementById('cropZoomRange');
        if (cropZoomRange) {
            cropZoomRange.addEventListener('input', (e) => {
                // Map range 0-1 to reasonable zoom
                if (cropper) cropper.zoomTo(parseFloat(e.target.value) + 0.1);
            });
        }

        const applyCropBtn = document.getElementById('applyCropBtn');
        if (applyCropBtn) {
            applyCropBtn.addEventListener('click', () => {
                if (!cropper) return;
                cropper.getCroppedCanvas().toBlob((blob) => {
                    croppedBlob = blob;
                    const url = URL.createObjectURL(blob);

                    const previewImg = document.getElementById('previewImg');
                    const imagePreview = document.getElementById('imagePreview');

                    if (previewImg) previewImg.src = url;
                    if (imagePreview) imagePreview.classList.remove('d-none');

                    const modal = bootstrap.Modal.getInstance(cropModalEl);
                    modal.hide();
                }, 'image/jpeg');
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

        // Profile Edit Listeners
        const profilePicFile = document.getElementById('profilePicFile');
        if (profilePicFile) {
            profilePicFile.addEventListener('change', function (e) {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = function (e) {
                        document.getElementById('editProfilePreview').src = e.target.result;
                    }
                    reader.readAsDataURL(file);
                }
            });
        }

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
            Toast.success('Registration successful! Welcome to MiniInsta.');
            setTimeout(() => window.location.href = '/', 1000);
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
    }
}

async function loadFeed() {
    try {
        const res = await fetch(`${API_URL}/posts`);
        if (!res.ok) throw new Error('Failed to fetch posts');
        const posts = await res.json();
        const feed = document.getElementById('postFeed');
        const loader = document.getElementById('loader');
        if (loader) loader.classList.add('d-none');
        if (!feed) return;

        feed.innerHTML = '';
        if (!Array.isArray(posts)) {
            feed.innerHTML = `<div class="p-5 text-center text-muted">Failed to load feed</div>`;
            return;
        }

        if (posts.length === 0) {
            feed.innerHTML = `<div class="p-5 text-center text-muted">No posts found. Start following people!</div>`;
            return;
        }

        posts.forEach(post => {
            feed.innerHTML += createPostHTML(post);
        });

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

        // Fetch counts for all posts
        posts.forEach(post => updateCommentCount(post._id));
    } catch (err) {
        console.error(err);
        const loader = document.getElementById('loader');
        if (loader) loader.classList.add('d-none');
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

                <div class="view-comments-link" id="view-all-link-${post._id}" style="display: none;" onclick="loadComments('${post._id}')">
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

        return comments;
    } catch (err) {
        console.error(err);
        return [];
    }
}

function prependPost(post) {
    const feed = document.getElementById('postFeed');
    feed.insertAdjacentHTML('afterbegin', createPostHTML(post));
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
        const likeIcon = postCard.querySelector('.post-actions .bi-heart, .post-actions .bi-heart-fill');
        const likeCount = postCard.querySelector('.post-likes-count span');

        likeCount.innerText = `${likes.length} likes`;
        if (likes.includes(currentUser?.id || currentUser?._id)) {
            likeIcon.className = 'bi bi-heart-fill';
        } else {
            likeIcon.className = 'bi bi-heart';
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
    if (!confirm('Delete this comment?')) return;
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

// Delete Post
async function deletePost(postId) {
    if (!confirm('Are you sure you want to delete this post?')) return;
    try {
        await fetch(`${API_URL}/posts/${postId}`, {
            method: 'DELETE',
            headers: { 'x-auth-token': token }
        });
        document.getElementById(`post-${postId}`).remove();
    } catch (err) {
        console.error(err);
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
        const res = await fetch(`${API_URL}/posts/user/${userId}`);
        if (!res.ok) throw new Error('Failed to load user posts');
        const posts = await res.json();
        const container = document.getElementById('userPosts');
        if (!container) return;

        // Update post counts
        if (document.getElementById('postCount')) document.getElementById('postCount').innerText = posts.length;
        if (document.getElementById('postCountMobile')) document.getElementById('postCountMobile').innerText = posts.length;

        if (posts.length === 0) {
            container.innerHTML = `<div class="col-12 text-center py-5 text-muted"><i class="bi bi-camera fs-1 d-block mb-3"></i>No posts yet</div>`;
            return;
        }

        container.innerHTML = posts.map(post => `
            <div class="grid-post-item ratio ratio-1x1 bg-light d-flex align-items-center justify-content-center" onclick="openPostModal('${post._id}')">
                ${post.image ?
                `<img src="${post.image}" class="w-100 h-100 object-fit-cover">` :
                `<div class="p-3 text-center d-flex flex-column align-items-center justify-content-center h-100 w-100">
                    <p class="small mb-0 text-truncate" style="max-width: 90%; font-size: 12px;">${post.content}</p>
                 </div>`
            }
                <div class="grid-post-overlay">
                    <span><i class="bi bi-heart-fill"></i> ${post.likes.length}</span>
                    <span><i class="bi bi-chat-fill"></i> ${post.comments ? post.comments.length : 0}</span>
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
        // Fallback to separate page if modal doesn't exist on this page
        window.location.href = `/post.html?id=${postId}`;
        return;
    }

    const contentEl = document.getElementById('postDetailContent');
    contentEl.innerHTML = '<div class="p-5 text-center w-100"><div class="spinner-border text-primary"></div></div>';

    const modal = new bootstrap.Modal(modalEl);
    modal.show();

    try {
        const res = await fetch(`${API_URL}/posts/${postId}`);
        if (!res.ok) throw new Error('Post not found');
        const post = await res.json();

        const isLiked = post.likes.includes(currentUser?.id || currentUser?._id);

        contentEl.innerHTML = `
            <div class="post-detail-image-side">
                ${post.image ? `<img src="${post.image}" alt="Post content">` : `<div class="text-white p-4 text-center">${post.content}</div>`}
            </div>
            <div class="post-detail-info-side">
                <div class="post-detail-header">
                    <img src="${post.user.profilePic || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'}" 
                         class="rounded-circle me-3" width="32" height="32" style="object-fit:cover;">
                    <span class="fw-bold" style="font-size: 0.9rem;">${post.user.username}</span>
                </div>
                
                <div class="post-detail-comments" id="modalCommentList">
                    <div class="mb-3" style="font-size: 0.9rem;">
                        <strong>${post.user.username}</strong> ${post.content}
                    </div>
                    <div id="modalFullComments">
                        <div class="text-center p-3"><div class="spinner-border spinner-border-sm text-muted"></div></div>
                    </div>
                </div>
                
                <div class="post-detail-footer">
                    <div class="d-flex gap-3 mb-2 fs-4">
                        <i class="bi ${isLiked ? 'bi-heart-fill text-danger' : 'bi-heart'}" style="cursor:pointer" onclick="toggleLike('${post._id}')"></i>
                        <i class="bi bi-chat" style="cursor:pointer"></i>
                        <i class="bi bi-send ms-auto" style="cursor:pointer" onclick="openShareModal('${post._id}')"></i>
                    </div>
                    <div class="fw-bold mb-1" style="font-size: 0.9rem;">${post.likes.length} likes</div>
                    <div class="text-muted" style="font-size: 0.7rem;">${new Date(post.createdAt).toLocaleDateString()}</div>
                    
                    <div class="mt-3 border-top pt-3">
                        <div class="input-group">
                            <input type="text" class="form-control border-0 p-0 shadow-none" 
                                   placeholder="Add a comment..." id="modalCommentInput" style="font-size: 0.9rem;">
                            <button class="btn btn-link text-primary fw-bold text-decoration-none p-0" 
                                    onclick="submitModalComment('${post._id}')">Post</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        loadModalComments(postId);

        // Bind Enter key
        document.getElementById('modalCommentInput').onkeypress = (e) => {
            if (e.key === 'Enter') submitModalComment(post._id);
        };

    } catch (err) {
        console.error(err);
        contentEl.innerHTML = '<div class="p-5 text-center w-100">Failed to load post</div>';
    }
}

async function loadModalComments(postId) {
    try {
        const res = await fetch(`${API_URL}/posts/${postId}/comments`);
        const comments = await res.json();
        const list = document.getElementById('modalFullComments');
        if (!list) return;

        if (comments.length === 0) {
            list.innerHTML = '<div class="text-center text-muted small py-3">No comments yet</div>';
            return;
        }

        list.innerHTML = comments.map(c => `
            <div class="mb-3 d-flex align-items-start" style="font-size: 0.85rem;">
                <img src="${c.user.profilePic || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'}" 
                     class="rounded-circle me-2" width="28" height="28" style="object-fit:cover;">
                <div>
                    <strong>${c.user.username}</strong> ${c.content}
                    <div class="text-muted mt-1" style="font-size: 0.7rem;">${new Date(c.createdAt).toLocaleDateString()}</div>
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
    const bio = document.getElementById('editBio').value;
    const username = document.getElementById('editUsername').value;
    const fileInput = document.getElementById('profilePicFile');

    const formData = new FormData();
    formData.append('bio', bio);
    formData.append('username', username);
    if (fileInput.files[0]) {
        formData.append('profilePic', fileInput.files[0]);
    }

    try {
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
    } catch (err) {
        console.error(err);
    }
}

// Share Functionality
let allFollowers = [];
async function openShareModal(postId) {
    if (!token) return Toast.error('Please login to share posts');
    const modal = new bootstrap.Modal(document.getElementById('shareModal'));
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
        <div class="list-group-item border-0 d-flex align-items-center justify-content-between p-3 share-item" onclick="shareWithUser('${postId}', '${f._id || f.id}', '${f.username}')">
            <div class="d-flex align-items-center">
                <img src="${f.profilePic || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'}" class="rounded-circle me-3" width="44" height="44" style="object-fit: cover;">
                <span class="fw-bold" style="font-size: 0.9rem;">${f.username}</span>
            </div>
            <button class="btn btn-primary btn-sm rounded-pill px-3 shadow-sm fw-bold" 
                    id="share-btn-${f._id || f.id}" 
                    style="font-size: 0.8rem; height: 32px; min-width: 60px;">
                Send
            </button>
        </div>
    `).join('');
}

async function shareWithUser(postId, userId, username) {
    const ev = window.event || event;
    if (ev) ev.stopPropagation();

    const btn = document.getElementById(`share-btn-${userId}`);
    if (!btn || btn.classList.contains('share-btn-sent')) return;

    btn.innerText = 'Sent';
    btn.classList.add('share-btn-sent');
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
                text: `Shared a post by ${username}`
            })
        });

        if (!res.ok) {
            btn.innerText = 'Error';
            btn.classList.remove('share-btn-sent');
            btn.disabled = false;
        }
    } catch (err) {
        console.error(err);
        btn.innerText = 'Error';
        btn.classList.remove('share-btn-sent');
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
            Toast.success('Account deleted successfully');
            setTimeout(() => {
                localStorage.clear();
                window.location.href = '/login.html';
            }, 2000);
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
            icon.className = 'bi bi-check-circle-fill me-2 rule-icon text-success';
        } else {
            rule.element.classList.remove('text-muted', 'text-success');
            rule.element.classList.add('text-danger');
            icon.className = 'bi bi-x-circle me-2 rule-icon text-danger';
        }
        return isValid ? 1 : 0;
    }

    function resetRules() {
        Object.values(rules).forEach(rule => {
            if (rule.element) {
                const icon = rule.element.querySelector('i');
                rule.element.classList.remove('text-success', 'text-danger');
                rule.element.classList.add('text-muted');
                icon.className = 'bi bi-circle me-2 rule-icon';
            }
        });
    }

    function checkPassword(value) {
        if (!value) {
            validationBox.style.display = 'none';
            resetRules();
            if (submitBtn) submitBtn.disabled = true;
            return;
        }

        // validationBox.style.display = 'block'; // Moved logic

        let validCount = 0;

        // Check all rules
        for (const key in rules) {
            const isValid = rules[key].regex.test(value);
            validCount += updateRule(rules[key], isValid);
        }

        // Visibility Logic (Instant Hide)
        if (validCount === 3) {
            validationBox.style.display = 'none';
        } else {
            validationBox.style.display = 'block';
        }

        // Strength Calculation
        let strength = 'Weak';
        let colorClass = 'bg-danger'; // Red
        let width = '10%';

        if (validCount === 3) {
            strength = 'Strong';
            colorClass = 'bg-success'; // Green
            width = '100%';
        } else if (validCount === 2) {
            strength = 'Medium';
            colorClass = 'bg-warning'; // Orange
            width = '66%';
        } else if (validCount >= 1) {
            width = '33%';
        }

        if (strengthText) {
            strengthText.innerText = strength;
            strengthText.className = 'strength-value fw-bold';
            if (strength === 'Strong') strengthText.classList.add('text-success');
            else if (strength === 'Medium') strengthText.classList.add('text-warning');
            else strengthText.classList.add('text-danger');
        }

        if (strengthBar) {
            strengthBar.className = 'strength-bar-fill';
            strengthBar.classList.remove('bg-danger', 'bg-warning', 'bg-success', 'bg-weak', 'bg-medium', 'bg-strong');
            strengthBar.classList.add(colorClass);
            strengthBar.style.width = width;
        }

        // Button Logic
        // Button Logic: Enable ONLY if all 3 rules pass
        if (submitBtn) {
            submitBtn.disabled = (validCount < 3);
        }
    }

    passwordInput.addEventListener('input', (e) => {
        checkPassword(e.target.value);
    });

    passwordInput.addEventListener('focus', () => {
        if (passwordInput.value) checkPassword(passwordInput.value);
    });
}
