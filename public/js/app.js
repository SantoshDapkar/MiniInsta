// State Management
let currentUser = JSON.parse(localStorage.getItem('user'));
let token = localStorage.getItem('token');

// API Configuration
const API_URL = '/api';

// DOM Elements
document.addEventListener('DOMContentLoaded', () => {
    // 1. Initial UI setup
    updateAuthUI();
    initApp();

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
                    document.getElementById('imagePreview').classList.remove('d-none');
                    document.getElementById('previewImg').src = e.target.result;
                }
                reader.readAsDataURL(file);
            }
        });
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

    }

    const mobileSearch = document.getElementById('mobileSearch');
    if (mobileSearch) {
        mobileSearch.onmousedown = (e) => e.preventDefault();
        mobileSearch.onclick = (e) => {
            e.preventDefault();
            alert('Search feature is coming soon to the mobile view!');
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
            window.location.href = '/';
        } else {
            alert(data.msg || 'Login failed');
        }
    } catch (err) {
        console.error('Login Error:', err);
        alert('Could not connect to server. Please check your connection.');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('regUsername').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;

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
            window.location.href = '/';
        } else {
            alert(data.msg || 'Registration failed');
        }
    } catch (err) {
        console.error(err);
    }
}

// Post Handlers
async function handleCreatePost() {
    const content = document.getElementById('postContent').value;
    const fileInput = document.getElementById('postImageFile');

    if (!content && !fileInput.files[0]) return;

    const formData = new FormData();
    formData.append('content', content);
    if (fileInput.files[0]) {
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
        document.getElementById('postContent').value = '';
        fileInput.value = '';
        document.getElementById('imagePreview').classList.add('d-none');
        document.getElementById('previewImg').src = '';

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
    if (!post || !post.user) return ''; // Robustness: Skip malformed posts
    const isLiked = post.likes.includes(currentUser?.id || currentUser?._id);
    const canEdit = currentUser?.id === post.user._id || currentUser?._id === post.user._id;

    return `
        <div class="card post-card fade-in" id="post-${post._id}">
            <!-- User Header -->
            <div class="post-header">
                <div class="d-flex align-items-center">
                    <img src="${post.user.profilePic || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'}" class="rounded-circle me-3 profile-img" alt="Avatar" style="cursor:pointer" onclick="window.location.href='/profile.html?id=${post.user._id}'">
                    <h6 class="mb-0 fw-bold" style="cursor:pointer" onclick="window.location.href='/profile.html?id=${post.user._id}'">${post.user.username || 'Anonymous'}</h6>
                </div>
                ${canEdit ? `
                    <div class="dropdown">
                        <button class="btn btn-link link-dark p-0" data-bs-toggle="dropdown"><i class="bi bi-three-dots"></i></button>
                        <ul class="dropdown-menu dropdown-menu-end shadow-sm border-0">
                            <li><a class="dropdown-item" href="#" onclick="openEditModal('${post._id}', '${post.content}', '${post.image}')">Edit</a></li>
                            <li><a class="dropdown-item text-danger" href="#" onclick="deletePost('${post._id}')">Delete</a></li>
                        </ul>
                    </div>
                ` : ''}
            </div>

            <!-- Full Width Image -->
            ${post.image ? `
                <div class="post-image-container">
                    <img src="${post.image}" class="post-image" alt="Post Image" ondoubleclick="toggleLike('${post._id}')">
                </div>
            ` : ''}

            <!-- Footer Area -->
            <div class="post-footer">
                <div class="post-actions">
                    <i class="bi ${isLiked ? 'bi-heart-fill' : 'bi-heart'}" onclick="toggleLike('${post._id}')"></i>
                    <i class="bi bi-chat" onclick="loadComments('${post._id}')"></i>
                    <i class="bi bi-send ms-auto" onclick="openShareModal('${post._id}')"></i>
                </div>
                
                <div class="post-stats d-flex gap-3 mb-2">
                    <div class="post-likes-count fw-bold" style="font-size: 0.9rem;">
                        <span>${post.likes.length}</span> likes
                    </div>
                    <div class="post-comments-count fw-bold" style="font-size: 0.9rem; cursor: pointer;" onclick="loadComments('${post._id}')">
                        <span id="comment-count-summary-${post._id}">0</span> comments
                    </div>
                </div>

                <div class="post-caption text-break">
                    <strong>${post.user.username}</strong> ${post.content}
                </div>

                <div class="view-comments-link" onclick="loadComments('${post._id}')">
                    View all <span id="comment-count-${post._id}">...</span> comments
                </div>

                <div id="comments-${post._id}" class="mt-2 d-none">
                    <div class="comment-list mb-2"></div>
                    <div class="comment-input-container border-top pt-2">
                        <input type="text" class="form-control border-0 bg-transparent p-0" placeholder="Add a comment..." onkeypress="if(event.key==='Enter') { addComment('${post._id}', this.value); this.value=''; }">
                    </div>
                </div>
                
                <div class="small text-muted text-uppercase mt-2" style="font-size: 0.7rem;">
                    ${new Date(post.createdAt).toLocaleDateString()}
                </div>
            </div>
        </div>
    `;
}

// Separate function to update comment count
async function updateCommentCount(postId) {
    try {
        const res = await fetch(`${API_URL}/posts/${postId}/comments`);
        const comments = await res.json();
        const countEl = document.getElementById(`comment-count-${postId}`);
        const countSummaryEl = document.getElementById(`comment-count-summary-${postId}`);
        if (countEl) countEl.innerText = comments.length;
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
    if (!token) return alert('Please login to like');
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

        likeCount.innerText = likes.length;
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
async function loadComments(postId) {
    const container = document.getElementById(`comments-${postId}`);
    container.classList.toggle('d-none');
    if (container.classList.contains('d-none')) return;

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
    if (!token) return alert('Please login to comment');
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
        loadComments(postId); // Refresh comments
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
        loadComments(postId);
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

        document.getElementById('profilePic').src = user.profilePic;
        document.getElementById('profileUsername').innerText = user.username;
        document.getElementById('profileBio').innerText = user.bio || 'No bio yet.';
        document.getElementById('followerCount').innerText = user.followers.length;
        document.getElementById('followingCount').innerText = user.following.length;

        const actions = document.getElementById('profileActions');
        const currentUserId = currentUser?.id || currentUser?._id;

        if (currentUserId === user._id || currentUserId === user.id) {
            actions.innerHTML = `<button class="btn btn-outline-primary px-4 rounded-pill fw-bold" onclick="openEditProfileModal()">Edit Profile</button>`;
        } else if (token) {
            const isFollowing = user.followers.some(f => {
                const fId = f._id || f.id || f;
                return fId.toString() === currentUserId.toString();
            });
            actions.innerHTML = `
                <div class="d-flex gap-2 justify-content-center">
                    <button class="btn ${isFollowing ? 'btn-outline-secondary' : 'btn-primary'} px-4 rounded-pill fw-bold" onclick="toggleFollow('${user._id}')">
                        ${isFollowing ? 'Following' : 'Follow'}
                    </button>
                    <button class="btn btn-outline-primary px-4 rounded-pill fw-bold" onclick="window.location.href='/chat.html?user=${user._id}'">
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

        if (posts.length === 0) {
            container.innerHTML = `<div class="col-12 text-center py-5 text-muted"><i class="bi bi-camera fs-1 d-block mb-3"></i>No posts yet</div>`;
            return;
        }

        container.innerHTML = posts.map(post => `
            <div class="position-relative ratio ratio-1x1" style="cursor:pointer; overflow:hidden;" onclick="openPostModal('${post._id}')">
                ${post.image ? `<img src="${post.image}" class="img-fluid object-fit-cover w-100 h-100 transition-all hover-scale">` : `<div class="bg-light d-flex align-items-center justify-content-center h-100"><p class="small text-truncate p-3 text-center mb-0">${post.content}</p></div>`}
                <div class="hover-overlay d-flex align-items-center justify-content-center">
                    <div class="text-white fw-bold">
                        <span><i class="bi bi-heart-fill me-1"></i>${post.likes.length}</span>
                    </div>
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
function openEditModal(id, content, image) {
    const modal = new bootstrap.Modal(document.getElementById('editPostModal'));
    document.getElementById('editPostContent').value = content;
    document.getElementById('editPreviewImg').src = image || '';
    document.getElementById('savePostBtn').onclick = () => savePostEdit(id);
    modal.show();
}

async function savePostEdit(id) {
    const content = document.getElementById('editPostContent').value;
    const fileInput = document.getElementById('editPostImageFile');

    const formData = new FormData();
    formData.append('content', content);
    if (fileInput.files[0]) {
        formData.append('image', fileInput.files[0]);
    }

    try {
        await fetch(`${API_URL}/posts/${id}`, {
            method: 'PUT',
            headers: {
                'x-auth-token': token
            },
            body: formData
        });
        window.location.reload();
    } catch (err) {
        console.error(err);
    }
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
    document.getElementById('editProfilePreview').src = document.getElementById('profilePic').src;
    modal.show();
}

async function handleSaveProfile() {
    const bio = document.getElementById('editBio').value;
    const fileInput = document.getElementById('profilePicFile');

    const formData = new FormData();
    formData.append('bio', bio);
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
    if (!token) return alert('Please login to share');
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
