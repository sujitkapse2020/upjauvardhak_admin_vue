<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { API_BASE_URL } from '@/config/api'
import avatar from '@/assets/images/avatars/8.jpg'

const router = useRouter()

const itemsCount = 42
const showLogoutModal = ref(false)
const loggingOut = ref(false)

const confirmLogout = () => {
  showLogoutModal.value = true
}

const logout = async () => {
  loggingOut.value = true
  const token = localStorage.getItem('admin_token')

  try {
    await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: '',
    })
  } catch {
    // Clear local session even if the request fails.
  } finally {
    localStorage.removeItem('admin_token')
    localStorage.removeItem('admin_user')
    loggingOut.value = false
    showLogoutModal.value = false
    await router.push('/admin')
  }
}
</script>

<template>
  <CDropdown placement="bottom-end" variant="nav-item">
    <CDropdownToggle class="py-0 pe-0" :caret="false">
      <CAvatar :src="avatar" size="md" />
    </CDropdownToggle>
    <CDropdownMenu class="pt-0">
      <CDropdownHeader
        component="h6"
        class="bg-body-secondary text-body-secondary fw-semibold mb-2 rounded-top"
      >
        Account
      </CDropdownHeader>
      <CDropdownItem>
        <CIcon icon="cil-bell" /> Updates
        <CBadge color="info" class="ms-auto">{{ itemsCount }}</CBadge>
      </CDropdownItem>
      <CDropdownItem>
        <CIcon icon="cil-envelope-open" /> Messages
        <CBadge color="success" class="ms-auto">{{ itemsCount }}</CBadge>
      </CDropdownItem>
      <CDropdownItem>
        <CIcon icon="cil-task" /> Tasks
        <CBadge color="danger" class="ms-auto">{{ itemsCount }}</CBadge>
      </CDropdownItem>
      <CDropdownItem>
        <CIcon icon="cil-comment-square" /> Comments
        <CBadge color="warning" class="ms-auto">{{ itemsCount }}</CBadge>
      </CDropdownItem>
      <CDropdownHeader
        component="h6"
        class="bg-body-secondary text-body-secondary fw-semibold my-2"
      >
        Settings
      </CDropdownHeader>
      <CDropdownItem> <CIcon icon="cil-user" /> Profile </CDropdownItem>
      <CDropdownItem> <CIcon icon="cil-settings" /> Settings </CDropdownItem>
      <CDropdownItem>
        <CIcon icon="cil-dollar" /> Payments
        <CBadge color="secondary" class="ms-auto">{{ itemsCount }}</CBadge>
      </CDropdownItem>
      <CDropdownItem>
        <CIcon icon="cil-file" /> Projects
        <CBadge color="primary" class="ms-auto">{{ itemsCount }}</CBadge>
      </CDropdownItem>
      <CDropdownDivider />
      <CDropdownItem> <CIcon icon="cil-shield-alt" /> Lock Account </CDropdownItem>
      <CDropdownItem @click="confirmLogout"> <CIcon icon="cil-lock-locked" /> Logout </CDropdownItem>
    </CDropdownMenu>
  </CDropdown>

  <CModal :visible="showLogoutModal" @close="showLogoutModal = false">
    <CModalHeader>
      <CModalTitle>Confirm Logout</CModalTitle>
    </CModalHeader>
    <CModalBody>
      <p class="mb-0">Are you sure you want to logout?</p>
    </CModalBody>
    <CModalFooter>
      <CButton color="secondary" variant="outline" :disabled="loggingOut" @click="showLogoutModal = false">
        Cancel
      </CButton>
      <CButton color="danger" :disabled="loggingOut" @click="logout">
        {{ loggingOut ? 'Logging out...' : 'Logout' }}
      </CButton>
    </CModalFooter>
  </CModal>
</template>
