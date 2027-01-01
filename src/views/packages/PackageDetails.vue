<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { API_BASE_URL } from '@/config/api'

const route = useRoute()
const router = useRouter()

const pkg = ref(null)
const loading = ref(false)
const error = ref('')

const normalizePackage = (payload) => {
  if (!payload) return null
  if (payload.data && !Array.isArray(payload.data)) return payload.data
  if (payload.package && !Array.isArray(payload.package)) return payload.package
  if (Array.isArray(payload.data)) return payload.data[0] || null
  if (payload.id || payload.name || payload.package_name) return payload
  return null
}

const loadPackage = async () => {
  loading.value = true
  error.value = ''
  const token = localStorage.getItem('admin_token')

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/membership/packages/${route.params.id}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      error.value = data?.message || data?.error || 'Unable to load package details.'
      pkg.value = null
      return
    }

    pkg.value = normalizePackage(data)
    if (!pkg.value) error.value = 'Package not found.'
  } catch {
    error.value = 'Unable to connect to the server. Please try again.'
    pkg.value = null
  } finally {
    loading.value = false
  }
}

const packageName = (item) => item?.name || item?.package_name || item?.title || '-'
const packagePrice = (item) => {
  const value = item?.price ?? item?.amount ?? item?.package_price
  return value === null || value === undefined || value === '' ? '-' : `₹ ${value}`
}
const packageDuration = (item) => {
  const value = item?.duration ?? item?.duration_days ?? item?.validity ?? item?.validity_days
  if (value === null || value === undefined || value === '') return '-'
  const unit = item?.duration_unit || 'months'
  return `${value} ${unit}`
}

const formatDateTime = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const hasTime = /T|\d{2}:\d{2}/.test(String(value))
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    ...(hasTime ? { timeStyle: 'short' } : {}),
  }).format(date)
}
const statusLabel = (item) => {
  const status = item?.status ?? item?.is_active
  if (status === 1 || status === true || String(status).toLowerCase() === 'active') return 'Active'
  if (status === 0 || status === false || String(status).toLowerCase() === 'inactive') return 'Inactive'
  return status || '-'
}
const statusColor = (item) => {
  const normalized = String(item?.status ?? item?.is_active ?? '').toLowerCase()
  if (normalized === 'active' || normalized === '1' || normalized === 'true') return 'success'
  if (normalized === 'inactive' || normalized === '0' || normalized === 'false') return 'danger'
  return 'warning'
}

onMounted(loadPackage)
</script>

<template>
  <CRow>
    <CCol :xs="12" :lg="8">
      <CCard class="mb-4">
        <CCardHeader class="d-flex justify-content-between align-items-center">
          <strong>Package Details</strong>
          <CButton color="secondary" variant="outline" size="sm" @click="router.push('/packages')">
            Back
          </CButton>
        </CCardHeader>
        <CCardBody>
          <CAlert v-if="error" color="danger" class="mb-3">{{ error }}</CAlert>
          <div v-if="loading" class="text-body-secondary py-3">Loading package...</div>

          <template v-else-if="pkg">
            <CRow class="mb-3">
              <CCol :sm="4" class="fw-semibold">Name</CCol>
              <CCol :sm="8">{{ packageName(pkg) }}</CCol>
            </CRow>
            <CRow class="mb-3">
              <CCol :sm="4" class="fw-semibold">Price</CCol>
              <CCol :sm="8">{{ packagePrice(pkg) }}</CCol>
            </CRow>
            <CRow class="mb-3">
              <CCol :sm="4" class="fw-semibold">Duration</CCol>
              <CCol :sm="8">{{ packageDuration(pkg) }}</CCol>
            </CRow>
            <CRow class="mb-3">
              <CCol :sm="4" class="fw-semibold">Description</CCol>
              <CCol :sm="8">{{ pkg.description || '-' }}</CCol>
            </CRow>
            <CRow class="mb-3">
              <CCol :sm="4" class="fw-semibold">Effective From</CCol>
              <CCol :sm="8">{{ formatDateTime(pkg.effective_from) }}</CCol>
            </CRow>
            <CRow class="mb-3">
              <CCol :sm="4" class="fw-semibold">Effective Until</CCol>
              <CCol :sm="8">{{ formatDateTime(pkg.effective_until) }}</CCol>
            </CRow>
            <CRow class="mb-3">
              <CCol :sm="4" class="fw-semibold">Status</CCol>
              <CCol :sm="8">
                <CBadge :color="statusColor(pkg)">{{ statusLabel(pkg) }}</CBadge>
              </CCol>
            </CRow>
          </template>
        </CCardBody>
      </CCard>
    </CCol>
  </CRow>
</template>
