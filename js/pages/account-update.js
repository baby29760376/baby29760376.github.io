// SPDX-License-Identifier: MIT
// Copyright (c) 2026 新北市政府青年局
// 帳號更新頁面（首次登入設定新密碼、重設密碼）

function renderAccountUpdatePage() {
  const isRecovery = state.user && state.user.isRecovery;

  return `
    <div class="max-w-md mx-auto">
      <div class="bg-white rounded-2xl shadow-xl overflow-hidden">
        <div class="bg-gradient-to-r from-yellow-400 to-amber-400 px-8 py-6 text-center">
          <div class="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
            <span class="text-4xl">🔑</span>
          </div>
          <h2 class="text-2xl font-bold text-white">
            ${isRecovery ? '重置您的密碼' : '請設定您的新密碼'}
          </h2>
          <p class="text-yellow-100 mt-2">
            ${isRecovery ? '請輸入您的新密碼' : '首次登入需變更密碼才能使用系統'}
          </p>
        </div>

        <div class="p-8">
          <div class="mb-6 p-4 bg-yellow-50 border-2 border-yellow-200 rounded-lg">
            <p class="text-yellow-800 text-sm flex items-start gap-2">
              <span class="text-lg">⚠️</span>
              <span>${isRecovery ? '請設定一個新密碼，設定完成後將返回登入頁面。' : '為了保護您的帳號安全，請設定一個新密碼。密碼設定後即可正常使用系統。'}</span>
            </p>
          </div>

          ${state.error ? `
            <div class="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
              ${escapeHtml(state.error)}
            </div>
          ` : ''}

          <div class="space-y-5">
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-2">新密碼</label>
              <div class="relative">
                <input type="password" id="newPassword" placeholder="請輸入新密碼（至少8個字元）"
                       class="w-full px-4 py-3 pr-12 border-2 border-gray-200 rounded-lg focus:border-yellow-400 focus:outline-none transition"
                       onkeydown="if(event.key==='Enter') document.getElementById('confirmPassword').focus()">
                <button type="button" onclick="togglePasswordVisibility('newPassword')"
                        class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition p-1">
                  ${EYE_ICONS.closed}
                </button>
              </div>
            </div>

            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-2">確認新密碼</label>
              <div class="relative">
                <input type="password" id="confirmPassword" placeholder="請再次輸入新密碼"
                       class="w-full px-4 py-3 pr-12 border-2 border-gray-200 rounded-lg focus:border-yellow-400 focus:outline-none transition"
                       onkeydown="if(event.key==='Enter') handleAccountUpdate()">
                <button type="button" onclick="togglePasswordVisibility('confirmPassword')"
                        class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition p-1">
                  ${EYE_ICONS.closed}
                </button>
              </div>
            </div>

            <button onclick="handleAccountUpdate()"
                    class="w-full py-3 bg-gradient-to-r from-yellow-400 to-amber-400 text-white font-bold rounded-lg hover:from-yellow-500 hover:to-amber-500 transition shadow-lg transform hover:scale-105">
              確認設定新密碼
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

async function handleAccountUpdate() {
  const newPassword = document.getElementById('newPassword').value;
  const confirmPassword = document.getElementById('confirmPassword').value;

  if (!newPassword || !confirmPassword) {
    state.error = '請填寫所有欄位';
    render();
    return;
  }

  if (newPassword.length < 8) {
    state.error = '密碼長度至少需要 8 個字元';
    render();
    return;
  }

  if (newPassword !== confirmPassword) {
    state.error = '兩次輸入的密碼不一致，請重新確認';
    render();
    return;
  }

  state.error = '';

  const isRecovery = state.user && state.user.isRecovery;

  try {
    // 1. 呼叫 Supabase Auth 更新密碼
    const updateResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: 'PUT',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${state.user.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ password: newPassword })
    });

    if (!updateResponse.ok) {
      const err = await updateResponse.json().catch(() => ({}));

      // 首次登入改密碼途中登入逾時（Supabase Auth 對無效或已撤銷的 token 回 401 / 403）
      const sessionInvalid = updateResponse.status === 401 ||
        (updateResponse.status === 403 && ['bad_jwt', 'session_not_found', 'session_expired', 'no_authorization'].includes(err.error_code));
      if (sessionInvalid && !isRecovery) {
        handleSessionExpired();
        return;
      }

      console.error('密碼更新失敗');
      state.error = '密碼更新失敗，連結可能已過期，請重新申請重置密碼';
      render();
      return;
    }

    // 2. 若是首次登入（非 recovery），才需要標記 password_changed
    if (!isRecovery) {
      const table = state.userRole === 'provider' ? 'child_care_providers' : 'parents';
      const markResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/${table}?user_id=eq.${state.user.id}`,
        {
          method: 'PATCH',
          headers: {
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${state.user.token}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify({ password_changed: true })
        }
      );

      if (!markResponse.ok) {
        console.error('標記 password_changed 失敗');
      }
    }

    // 3. 導向對應頁面
    if (isRecovery) {
      // 從忘記密碼信件來的 → 重設完直接回登入頁
      alert('✅ 密碼重置成功！請用新密碼重新登入。');
      resetState();
      clearSession();
      // 清除網址的 hash，避免重新整理又進入 recovery 流程
      history.replaceState(null, '', window.location.pathname);
      navigateTo('login');
    } else {
      // 首次登入 → 正常進入系統
      alert('✅ 密碼設定成功！歡迎使用系統。');
      state.user.password_changed = true;

      if (state.userRole === 'provider') {
        state.currentPage = 'profile';
        await fetchProviderData();
      } else if (state.userRole === 'parent') {
        state.currentPage = 'evaluate';
        await fetchParentData();
      }
    }

  } catch (error) {
    console.error('改密碼錯誤');
    state.error = '系統錯誤，請稍後再試';
    render();
  }
}
