<template>
  <div class="service-list">
    <!-- Stats Cards -->
    <el-row v-if="!hideStats" :gutter="20" class="stats-row summary-cards">
      <el-col class="service-stat-column">
        <div class="stat-card">
          <div class="stat-icon" style="background: #ecf5ff; color: #409EFF;">
            <el-icon :size="24"><Monitor /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-label">{{ $t('services.totalServices') }}</div>
            <div class="stat-value">{{ services.length }}</div>
          </div>
        </div>
      </el-col>
      <el-col class="service-stat-column">
        <div class="stat-card">
          <div class="stat-icon" style="background: #f0f9eb; color: #67C23A;">
            <el-icon :size="24"><CircleCheckFilled /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-label">{{ $t('services.healthy') }}</div>
            <div class="stat-value" style="color: #67C23A">{{ services.filter(s => getLiveStatus(s) === 'up').length }}</div>
          </div>
        </div>
      </el-col>
      <el-col class="service-stat-column">
        <div class="stat-card">
          <div class="stat-icon" style="background: #fdf6ec; color: #E6A23C;">
            <el-icon :size="24"><WarningFilled /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-label">{{ $t('services.warning') }}</div>
            <div class="stat-value" style="color: #E6A23C">{{ services.filter(s => getLiveStatus(s) === 'warning').length }}</div>
          </div>
        </div>
      </el-col>
      <el-col class="service-stat-column">
        <div class="stat-card">
          <div class="stat-icon" style="background: #fef0f0; color: #F56C6C;">
            <el-icon :size="24"><CircleCloseFilled /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-label">{{ $t('home.downUnknownUnmonitored') }}</div>
            <div class="stat-value" style="color: #F56C6C">{{ inactiveStats.down + inactiveStats.unknown + inactiveStats.unmonitored }}</div>
            <div class="stat-detail">{{ inactiveStats.down }} {{ $t('home.down') }}, {{ inactiveStats.unknown }} {{ $t('home.unknown') }}, {{ inactiveStats.unmonitored }} {{ $t('common.notMonitored') }}</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="card-title">{{ $t('services.title') }}</span>
          <div class="actions">
            <el-button v-if="!hideActions" @click="handleExport">
              <el-icon><Download /></el-icon> {{ $t('services.btnExport') }}
            </el-button>
            <template v-if="isAdmin && !hideActions">
              <el-upload
                action=""
                :show-file-list="false"
                :before-upload="handleImport"
                accept=".json"
                style="display: inline-block; margin: 0 10px;"
              >
                <el-button>
                  <el-icon><Upload /></el-icon> {{ $t('services.btnImport') }}
                </el-button>
              </el-upload>
            </template>
            <el-button v-if="isAdmin" type="primary" @click="handleAdd">
              <el-icon><Plus /></el-icon> {{ $t('services.btnAdd') }}
            </el-button>
          </div>
        </div>
      </template>

      <!-- Batch Actions Toolbar -->
      <div v-if="selectedServices.length > 0" class="batch-actions-bar">
        <div class="batch-info">
          <el-icon class="batch-icon"><Select /></el-icon>
          <span class="batch-count">{{ selectedServices.length }}</span>
          <span class="batch-text">{{ $t('services.selectedCount', { n: selectedServices.length }) }}</span>
        </div>
        <div class="batch-buttons">
          <el-button size="small" type="primary" plain @click="handleBatchEdit">
            <el-icon><Edit /></el-icon>
            <span class="button-text">{{ $t('services.batchEdit') }}</span>
          </el-button>
          <el-button size="small" type="danger" plain @click="handleBatchDelete">
            <el-icon><Delete /></el-icon>
            <span class="button-text">{{ $t('services.batchDelete') }}</span>
          </el-button>
          <el-button size="small" @click="clearSelection">
            <el-icon><Close /></el-icon>
            <span class="button-text">{{ $t('services.clearSelect') }}</span>
          </el-button>
        </div>
      </div>

      <!-- Filters -->
      <div class="filter-bar">
        <el-input v-model="searchQuery" :placeholder="$t('services.searchPlaceholder')" :prefix-icon="Search" style="width: 300px;" clearable />
        <el-select v-if="!currentProjectId && !hideProjectFilter" v-model="filterProject" :placeholder="$t('services.colProject')" clearable style="width: 180px;">
          <el-option :label="$t('services.allProjects')" value="" />
          <el-option 
            v-for="project in projects" 
            :key="project.id" 
            :label="project.name" 
            :value="project.id" 
          />
        </el-select>
        <el-select v-model="filterStatus" :placeholder="$t('common.status')" clearable style="width: 150px;">
          <el-option :label="$t('services.allStatus')" value="" />
          <el-option :label="$t('services.statusNormal')" value="up" />
          <el-option :label="$t('services.statusWarning')" value="warning" />
          <el-option :label="$t('services.statusDown')" value="down" />
          <el-option :label="$t('services.statusUnknown')" value="unknown" />
          <el-option :label="$t('common.notMonitored')" value="unmonitored" />
        </el-select>
      </div>

      <el-table 
        ref="serviceTableRef"
        :data="paginatedServices" 
        row-key="id"
        style="width: 100%" 
        :max-height="tableMaxHeight"
        v-loading="loading"
        @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" v-if="isAdmin" />
        <el-table-column :label="$t('services.colNo')" width="70" align="center">
          <template #default="{ $index }">
            <span class="no-column">{{ (currentPage - 1) * pageSize + $index + 1 }}</span>
          </template>
        </el-table-column>
        <el-table-column :label="$t('services.colStatus')" min-width="90">
          <template #header>
            <div class="sortable-header" @click="handleSort('status')">
              <span>{{ $t('services.colStatus') }}</span>
              <span class="sort-icon">
                <el-icon v-if="sortBy === 'status' && sortOrder === 'asc'"><CaretTop /></el-icon>
                <el-icon v-else-if="sortBy === 'status' && sortOrder === 'desc'"><CaretBottom /></el-icon>
                <el-icon v-else class="sort-icon-inactive"><DCaret /></el-icon>
              </span>
            </div>
          </template>
          <template #default="scope">
            <StatusBadge :status="getLiveStatus(scope.row)" />
          </template>
        </el-table-column>
        <el-table-column :label="$t('services.colName')" min-width="200">
          <template #header>
            <div class="sortable-header" @click="handleSort('name')">
              <span>{{ $t('services.colName') }}</span>
              <span class="sort-icon">
                <el-icon v-if="sortBy === 'name' && sortOrder === 'asc'"><CaretTop /></el-icon>
                <el-icon v-else-if="sortBy === 'name' && sortOrder === 'desc'"><CaretBottom /></el-icon>
                <el-icon v-else class="sort-icon-inactive"><DCaret /></el-icon>
              </span>
            </div>
          </template>
          <template #default="scope">
            <el-button link type="primary" style="font-weight: 500; white-space: normal; text-align: left; height: auto;" @click.stop="showServiceDetails(scope.row.id)">{{ scope.row.name }}</el-button>
            <div style="font-size: 12px; color: #909399;">
              {{ scope.row.host }}<template v-if="scope.row.port && !['script', 'file', 'log'].includes(scope.row.check_type)">:{{ scope.row.port }}</template>
            </div>
          </template>
        </el-table-column>
        <el-table-column :label="$t('services.colProject')" min-width="110" v-if="!currentProjectId">
          <template #header>
            <div class="sortable-header" @click="handleSort('project')">
              <span>{{ $t('services.colProject') }}</span>
              <span class="sort-icon">
                <el-icon v-if="sortBy === 'project' && sortOrder === 'asc'"><CaretTop /></el-icon>
                <el-icon v-else-if="sortBy === 'project' && sortOrder === 'desc'"><CaretBottom /></el-icon>
                <el-icon v-else class="sort-icon-inactive"><DCaret /></el-icon>
              </span>
            </div>
          </template>
          <template #default="scope">
            <el-tag size="small" type="warning" effect="plain" v-if="scope.row.project_name">
              {{ scope.row.project_name }}
            </el-tag>
            <span v-else style="color: #909399;">-</span>
          </template>
        </el-table-column>
        <el-table-column :label="$t('services.colResponse')" min-width="160">
          <template #default="scope">
            <template v-if="getLiveCheck(scope.row)">
              <el-progress 
                :percentage="Math.min(getLiveCheck(scope.row).response_time / 10, 100)" 
                :status="getResponseStatus(getLiveCheck(scope.row).response_time)"
                :show-text="false"
                style="width: 50px; display: inline-block; margin-right: 8px;"
              />
              <span>{{ getLiveCheck(scope.row).response_time }}ms</span>
              <el-button 
                v-if="scope.row.latestCheck?.output || scope.row.latestCheck?.stdout || scope.row.latestCheck?.stderr"
                link 
                type="primary" 
                size="small" 
                @click="viewCheckDetails(scope.row)"
                style="margin-left: 8px;">
                <el-icon><Document /></el-icon>
              </el-button>
            </template>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column :label="$t('services.colLastCheck')" min-width="110">
          <template #header>
            <div class="sortable-header" @click="handleSort('lastChecked')">
              <span>{{ $t('services.colLastCheck') }}</span>
              <span class="sort-icon">
                <el-icon v-if="sortBy === 'lastChecked' && sortOrder === 'asc'"><CaretTop /></el-icon>
                <el-icon v-else-if="sortBy === 'lastChecked' && sortOrder === 'desc'"><CaretBottom /></el-icon>
                <el-icon v-else class="sort-icon-inactive"><DCaret /></el-icon>
              </span>
            </div>
          </template>
          <template #default="scope">
            <span v-if="getLiveCheck(scope.row)">
              {{ formatTime(getLiveCheck(scope.row).checked_at) }}
            </span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column :label="$t('services.colCheckInterval')" min-width="100" align="center">
          <template #default="scope">
            <span class="interval-badge">⏱ {{ scope.row.check_interval }}s</span>
          </template>
        </el-table-column>
        <el-table-column :label="$t('services.colThresholdsTrigger')" min-width="110">
          <template #default="scope">
            <div class="threshold-cell" v-if="scope.row.warning_threshold != null">
              <div class="thr-row thr-warn">
                <span class="thr-lbl">W</span><span>{{ scope.row.warning_threshold }} {{ $t('services.unitFailures') }}</span>
              </div>
              <div class="thr-row thr-error">
                <span class="thr-lbl">E</span><span>{{ scope.row.error_threshold }} {{ $t('services.unitFailures') }}</span>
              </div>
              <div class="thr-row thr-trigger">
                <span class="thr-lbl thr-lbl-t">T</span><span>{{ scope.row.failure_threshold }} {{ $t('services.unitFailures') }}</span>
              </div>
            </div>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column :label="$t('services.colMonitoring')" min-width="120" align="center">
          <template #header>
            <div class="sortable-header" @click="handleSort('monitoring')">
              <span>{{ $t('services.colMonitoring') }}</span>
              <span class="sort-icon">
                <el-icon v-if="sortBy === 'monitoring' && sortOrder === 'asc'"><CaretTop /></el-icon>
                <el-icon v-else-if="sortBy === 'monitoring' && sortOrder === 'desc'"><CaretBottom /></el-icon>
                <el-icon v-else class="sort-icon-inactive"><DCaret /></el-icon>
              </span>
            </div>
          </template>
          <template #default="scope">
            <el-switch
              v-model="scope.row.enabled"
              :active-value="1"
              :inactive-value="0"
              :disabled="!isAdmin"
              @change="handleToggleMonitoring(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column :label="$t('services.colAlerts')" min-width="120" align="center">
          <template #header>
            <div class="sortable-header" @click="handleSort('alerts')">
              <span>{{ $t('services.colAlerts') }}</span>
              <span class="sort-icon">
                <el-icon v-if="sortBy === 'alerts' && sortOrder === 'asc'"><CaretTop /></el-icon>
                <el-icon v-else-if="sortBy === 'alerts' && sortOrder === 'desc'"><CaretBottom /></el-icon>
                <el-icon v-else class="sort-icon-inactive"><DCaret /></el-icon>
              </span>
            </div>
          </template>
          <template #default="scope">
            <el-switch
              v-model="scope.row.alert_enabled"
              :active-value="1"
              :inactive-value="0"
              :disabled="!isAdmin"
              @change="handleToggleAlerts(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="check_type" :label="$t('services.colType')" min-width="50">
          <template #default="scope">
            <el-tag size="small" type="info">{{ scope.row.check_type.toUpperCase() }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="$t('services.colActions')" min-width="230" align="right" v-if="isAdmin">
          <template #default="scope">
            <el-tooltip :content="$t('services.tooltipRunCheck')" placement="top" :show-after="300" effect="light" popper-class="ui-tooltip">
              <el-button
                size="small"
                type="primary"
                :plain="true"
                :loading="runningChecks.has(scope.row.id)"
                @click.stop="handleRunCheck(scope.row)"
                style="padding: 2px 7px; margin-right: 4px;"
              >
                <el-icon v-if="!runningChecks.has(scope.row.id)" style="margin-right:3px;"><VideoPlay /></el-icon>
                <span>{{ $t('services.btnRun') }}</span>
              </el-button>
            </el-tooltip>
            <el-button link type="success" size="small" @click="handleCopy(scope.row)">{{ $t('services.btnCopy') }}</el-button>
            <el-button link type="primary" size="small" @click="handleEdit(scope.row)">{{ $t('services.btnEdit') }}</el-button>
            <el-button link type="danger" size="small" @click="handleDelete(scope.row)">{{ $t('services.btnDelete') }}</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- Pagination -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 15, 20, 50]"
          :total="filteredServices.length"
          layout="total, sizes, prev, pager, next, jumper"
        />
      </div>
    </el-card>

    <!-- Batch Edit Dialog -->
    <el-dialog 
      v-model="batchEditDialogVisible" 
      :title="$t('services.batchEditTitle')" 
      width="600px">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        style="margin-bottom: 20px">
        <template #title>
          <span style="font-size: 13px;">{{ $t('services.batchEditInfo', { n: batchServiceIds.length }) }}</span>
        </template>
      </el-alert>

      <el-form :model="batchEditForm" label-width="160px">
        <el-form-item :label="$t('services.labelCheckInterval')">
          <el-alert
            type="warning"
            :closable="false"
            style="margin-bottom: 8px; font-size: 12px;">
            <span>{{ $t('services.batchIntervalNote') }}</span>
          </el-alert>
          <el-input-number 
            v-model="batchEditForm.check_interval" 
            :min="10" 
            :max="3600" 
            :placeholder="$t('services.placeholderKeepCurrent')"
            clearable
            style="width: 100%;" />
          <div class="form-tip">{{ $t('services.tipCheckInterval') }}</div>
        </el-form-item>

        <el-form-item :label="$t('services.labelWarnThreshold')">
          <el-input-number 
            v-model="batchEditForm.warning_threshold" 
            :min="1" 
            :max="30"
            :placeholder="$t('services.placeholderKeepCurrent')"
            clearable
            style="width: 100%;" />
          <div class="form-tip">{{ $t('services.tipWarnThreshold') }}</div>
        </el-form-item>

        <el-form-item :label="$t('services.labelErrorThreshold')">
          <el-input-number 
            v-model="batchEditForm.error_threshold" 
            :min="1" 
            :max="50"
            :placeholder="$t('services.placeholderKeepCurrent')"
            clearable
            style="width: 100%;" />
          <div class="form-tip">{{ $t('services.tipErrorThreshold') }}</div>
        </el-form-item>

        <el-form-item :label="$t('services.labelAlertTrigger')">
          <el-input-number 
            v-model="batchEditForm.failure_threshold" 
            :min="1" 
            :max="10"
            :placeholder="$t('services.placeholderKeepCurrent')"
            clearable
            style="width: 100%;" />
          <div class="form-tip">{{ $t('services.tipAlertTrigger') }}</div>
        </el-form-item>

        <el-form-item :label="$t('services.labelRiskLevel')">
          <el-select 
            v-model="batchEditForm.risk_level" 
            :placeholder="$t('services.placeholderKeepCurrent')"
            clearable
            style="width: 100%;">
            <el-option :label="$t('services.riskLowSimple')" value="low" />
            <el-option :label="$t('services.riskMediumSimple')" value="medium" />
            <el-option :label="$t('services.riskHighSimple')" value="high" />
            <el-option :label="$t('services.riskCriticalSimple')" value="critical" />
          </el-select>
        </el-form-item>

        <el-form-item :label="$t('services.labelServiceEnabled')">
          <el-select 
            v-model="batchEditForm.enabled" 
            :placeholder="$t('services.placeholderKeepCurrent')"
            clearable
            style="width: 100%;">
            <el-option :label="$t('common.enabled')" :value="true" />
            <el-option :label="$t('common.disabled')" :value="false" />
          </el-select>
        </el-form-item>

        <el-form-item :label="$t('services.labelAlertEnabled')">
          <el-select 
            v-model="batchEditForm.alert_enabled" 
            :placeholder="$t('services.placeholderKeepCurrent')"
            clearable
            style="width: 100%;">
            <el-option :label="$t('common.enabled')" :value="true" />
            <el-option :label="$t('common.disabled')" :value="false" />
          </el-select>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="batchEditDialogVisible = false">{{ $t('common.cancel') }}</el-button>
        <el-button type="primary" @click="submitBatchEdit">{{ $t('services.btnUpdateN', { n: batchServiceIds.length }) }}</el-button>
      </template>
    </el-dialog>

    <!-- Check Details Dialog -->
    <el-dialog
      v-model="checkDetailsVisible"
      :title="$t('services.checkDetailsTitle')"
      width="600px"
    >
      <div v-if="currentCheckDetails">
        <el-descriptions :column="1" border>
          <el-descriptions-item :label="$t('common.status')">
            <StatusBadge :status="currentCheckDetails.status" />
          </el-descriptions-item>
          <el-descriptions-item :label="$t('services.colResponse')">{{ currentCheckDetails.response_time }}ms</el-descriptions-item>
          <el-descriptions-item :label="$t('services.colLastCheck')">{{ formatTime(currentCheckDetails.checked_at) }}</el-descriptions-item>
          <el-descriptions-item :label="$t('services.checkMessage')" v-if="currentCheckDetails.error_message">
            <span class="text-error">{{ currentCheckDetails.error_message }}</span>
          </el-descriptions-item>
        </el-descriptions>

        <el-descriptions v-if="currentFileCheckRows" :column="1" border style="margin-top: 20px;">
          <el-descriptions-item v-for="row in currentFileCheckRows" :key="row.label" :label="row.label">
            {{ row.display }} <span v-if="row.raw" class="raw-value">({{ row.raw }})</span>
          </el-descriptions-item>
        </el-descriptions>

        <el-collapse v-if="!currentFileCheckRows && currentCheckOutput" style="margin-top: 20px;">
          <el-collapse-item :title="$t('services.checkOutput')" name="output">
            <pre class="check-output">{{ currentCheckOutput }}</pre>
          </el-collapse-item>
        </el-collapse>
      </div>
    </el-dialog>

    <ServiceDetailsDrawer v-model="serviceDetailsVisible" :service-id="detailsServiceId"
      @edit="editFromDetails" @checked="updateFromDetails" />

    <!-- Add Service Wizard -->
    <AddServiceWizard
      v-model="wizardDialogVisible"
      :is-edit="isEdit"
      :is-copy="isCopy"
      :edit-data="isEdit ? editingService : isCopy ? services.find(s => s.id === currentId) : null"
      :projects="projects"
      :hosts="hosts"
      :all-services="allServices"
      :dependency-types="dependencyTypes"
      :default-settings="generalSettings"
      @submit="handleWizardSubmit"
      @cancel="wizardDialogVisible = false"
      @host-created="handleHostCreated"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, reactive, computed, inject, watch, nextTick, toRaw, type Ref } from 'vue';
import { useRoute } from 'vue-router';
import { getService, getServices, getAllServices, createService, updateService, deleteService } from '../api/services';
import { getProjects, type ProjectWithStats } from '../api/projects';
import { getLatestCheck, runCheck } from '../api/checks';
import { getDependencyTypes, type DependencyType } from '../api/dependency-types';
import { createDependency, deleteDependency, getServiceDependencies } from '../api/dependencies';
import type { Service } from '../types/service';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Search, Download, Upload, Delete, Monitor, CircleCheckFilled, WarningFilled, CircleCloseFilled, Document, Edit, Select, Close, CaretTop, CaretBottom, DCaret, VideoPlay } from '@element-plus/icons-vue';
import StatusBadge from '../components/StatusBadge.vue';
import AddServiceWizard from '../components/AddServiceWizard.vue';
import ServiceDetailsDrawer from '../components/ServiceDetailsDrawer.vue';
import { formatFileSize, formatDuration, formatUnixTime } from '../utils/format';
import axios from 'axios';
import api from '../api';
import authUtils from '../utils/auth';
import type { ScheduleConfig } from '../types/schedule';
import { getHosts } from '../api/hosts';
import type { Host } from '../types/host';
import { useI18n } from 'vue-i18n';

// Props
const props = withDefaults(defineProps<{
  filterHostId?: string | null;  // 当在 Host 详情页使用时，按 host_id 过滤
  hideStats?: boolean;           // 隐藏统计卡片
  hideProjectFilter?: boolean;   // 隐藏项目筛选器
  hideActions?: boolean;         // 隐藏批量操作按钮（导入/导出）
}>(), {
  filterHostId: null,
  hideStats: false,
  hideProjectFilter: false,
  hideActions: false
});

// Router
const route = useRoute();
const { t } = useI18n();

// Manual check loading state
const runningChecks = ref<Set<string>>(new Set());
let sseSource: EventSource | null = null;
let _notifyProjectsThrottle: ReturnType<typeof setTimeout> | null = null;
function throttledNotifyProjects() {
  if (_notifyProjectsThrottle) return;
  _notifyProjectsThrottle = setTimeout(() => {
    notifyProjectsUpdated?.();
    _notifyProjectsThrottle = null;
  }, 2000);
}

onUnmounted(() => {
  if (sseSource) {
    sseSource.close();
    sseSource = null;
  }
  window.removeEventListener('resize', _onWindowResize);
});

async function handleRunCheck(service: any) {
  if (runningChecks.value.has(service.id)) return;
  runningChecks.value = new Set([...runningChecks.value, service.id]);
  try {
    const result = await runCheck(service.id);
    const statusMap: Record<string, string> = { up: 'success', down: 'error', warning: 'warning' };
    const msgType = (statusMap[result.status] || 'info') as 'success' | 'error' | 'warning' | 'info';
    const statusLabel = t(`statusLabels.${result.status}`) || result.status.toUpperCase();
    ElMessage[msgType](`${service.name}: ${statusLabel}${ result.response_time ? ` (${result.response_time}ms)` : '' }`);
    // Update only this service in-place — no full page reload
    const svc = services.value.find(s => s.id === service.id);
    if (svc) {
      const raw = toRaw(svc);
      raw.latestStatus = result.status;
      raw.latestCheck = result;
      liveStatus.set(service.id, { latestStatus: result.status, latestCheck: result });
    }
  } catch (e: any) {
    ElMessage.error(t('services.msgCheckFailed', { error: e.response?.data?.error || e.message }));
  } finally {
    const next = new Set(runningChecks.value);
    next.delete(service.id);
    runningChecks.value = next;
  }
}

// Permission check
const isAdmin = computed(() => authUtils.isAdmin());
const serviceDetailsVisible = ref(false);
const detailsServiceId = ref<string | null>(null);
const showServiceDetails = (id: string) => {
  detailsServiceId.value = id;
  serviceDetailsVisible.value = true;
};
const editFromDetails = (id: string) => {
  const service = services.value.find(item => item.id === id);
  if (service && isAdmin.value) {
    serviceDetailsVisible.value = false;
    handleEdit(service);
  }
};
const updateFromDetails = (id: string, result: any) => {
  const service = services.value.find(item => item.id === id);
  if (service) {
    service.latestStatus = result.status;
    service.latestCheck = result;
    liveStatus.set(id, { latestStatus: result.status, latestCheck: result });
  }
};

// Inject current project context
const currentProjectId = inject<Ref<string | undefined>>('currentProjectId');
const setCurrentProject = inject<(id: string | null) => void>('setCurrentProject');
const notifyProjectsUpdated = inject<() => void>('notifyProjectsUpdated');

// Dependency types
const dependencyTypes = ref<DependencyType[]>([]);

// Hosts for SSH configuration
const hosts = ref<Host[]>([]);

interface ServiceWithStatus extends Service {
  latestStatus?: string;
  latestCheck?: any;
}

const services = ref<ServiceWithStatus[]>([]);

// Separate reactive store for SSE live status data.
// toRaw() is used when mutating these from SSE, bypassing Vue's deep reactivity
// so el-table's internal deep watcher is NOT triggered → selection never cleared.
const liveStatus = reactive(new Map<string, { latestStatus: string; latestCheck: any }>());
const getLiveStatus = (row: ServiceWithStatus): string =>
  row.enabled === 0 ? 'unmonitored' : liveStatus.get(row.id)?.latestStatus || row.latestStatus || 'unknown';
const inactiveStats = computed(() => {
  const counts = { down: 0, unknown: 0, unmonitored: 0 };
  for (const service of services.value) {
    const status = getLiveStatus(service);
    if (status === 'down' || status === 'unknown' || status === 'unmonitored') counts[status]++;
  }
  return counts;
});
const getLiveCheck = (row: ServiceWithStatus) => {
  if (row.enabled === 0) return null;
  const live = liveStatus.get(row.id);
  if (!live) return row.latestCheck ?? null;
  return row.latestCheck
    ? { ...row.latestCheck, ...live.latestCheck }
    : live.latestCheck;
};
const allServices = ref<ServiceWithStatus[]>([]);  // All services for cross-project dependency selection
const projects = ref<ProjectWithStats[]>([]);
const loading = ref(false);
const wizardDialogVisible = ref(false);
const isEdit = ref(false);
const isCopy = ref(false);
const currentId = ref<string | null>(null);
const editingService = ref<Service | null>(null);

// General Settings
const generalSettings = ref({
  defaultInterval: 60,
  warningThreshold: 3,
  errorThreshold: 5,
  failureThreshold: 3,
  dataRetentionDays: 30
});

// Filters
const searchQuery = ref('');
const filterProject = ref('');
const filterStatus = ref('');

// Pagination
const currentPage = ref(1);
const pageSize = ref(15);

// Sorting
const sortBy = ref<string>(''); // 排序字段
const sortOrder = ref<'asc' | 'desc' | ''>(''); // 排序方向

// Batch operations
const selectedServices = ref<ServiceWithStatus[]>([]);
const batchEditDialogVisible = ref(false);
const batchServiceIds = ref<string[]>([]); // IDs captured at dialog open, decoupled from live selection
const serviceTableRef = ref<any>(null);
const batchEditForm = ref({
  check_interval: null as number | null,
  warning_threshold: null as number | null,
  error_threshold: null as number | null,
  failure_threshold: null as number | null,
  risk_level: null as string | null,
  enabled: null as boolean | null,
  alert_enabled: null as boolean | null
});

// Table max-height: keeps horizontal scrollbar within viewport
const tableMaxHeight = ref(Math.max(window.innerHeight - 500, 300));
const _onWindowResize = () => { tableMaxHeight.value = Math.max(window.innerHeight - 500, 300); };

// Check Details Dialog
const checkDetailsVisible = ref(false);
const currentCheckDetails = ref<any>(null);
const currentFileCheckRows = computed(() => {
  const details = currentCheckDetails.value?.details;
  if (!details || typeof details !== 'object' || details.mtime === undefined) return null;
  const rows: { label: string; display: string; raw?: string }[] = [];
  rows.push({ label: t('serviceDetails.fileCheck.path'), display: details.path || '-' });
  rows.push({ label: t('serviceDetails.fileCheck.modifiedTime'), display: formatUnixTime(details.mtime), raw: String(details.mtime) });
  rows.push({ label: t('serviceDetails.fileCheck.fileSize'), display: formatFileSize(details.size), raw: `${details.size} B` });
  rows.push({ label: t('serviceDetails.fileCheck.fileAge'), display: formatDuration(details.age_seconds), raw: `${details.age_seconds} sec` });
  if (details.content_match !== undefined) {
    rows.push({ label: t('serviceDetails.fileCheck.contentMatch'), display: details.content_match ? t('serviceDetails.fileCheck.matched') : t('serviceDetails.fileCheck.notMatched') });
  }
  const checkConfig = details.check_config;
  if (checkConfig && typeof checkConfig === 'object') {
    if (checkConfig.check_type) rows.push({ label: t('serviceDetails.fileCheck.checkType'), display: String(checkConfig.check_type) });
    if (checkConfig.min_size_kb !== undefined) rows.push({ label: t('serviceDetails.fileCheck.minSize'), display: formatFileSize(checkConfig.min_size_kb * 1024), raw: `${checkConfig.min_size_kb} KB` });
    if (checkConfig.max_age_minutes !== undefined) rows.push({ label: t('serviceDetails.fileCheck.maxAge'), display: formatDuration(checkConfig.max_age_minutes * 60), raw: `${checkConfig.max_age_minutes} min` });
    if (checkConfig.freshness_days !== undefined) rows.push({ label: t('serviceDetails.fileCheck.freshness'), display: t('serviceDetails.fileCheck.days', { n: checkConfig.freshness_days }) });
    if (checkConfig.content_pattern) rows.push({ label: t('serviceDetails.fileCheck.contentPattern'), display: String(checkConfig.content_pattern) });
  }
  return rows;
});
const currentCheckOutput = computed(() => {
  const result = currentCheckDetails.value;
  if (!result) return '';
  return [
    result.output,
    result.stdout ? `${t('services.checkStdout')}\n${result.stdout}` : '',
    result.stderr ? `${t('services.checkStderr')}\n${result.stderr}` : '',
    result.details && Object.keys(result.details).length ? JSON.stringify(result.details, null, 2) : ''
  ].filter(Boolean).join('\n\n');
});
const currentDetailsServiceId = ref<string | null>(null);

const viewCheckDetails = async (service: any) => {
    if (!service) return;
    const serviceId = service.id || service.service_id;
    if (!serviceId) {
        ElMessage.warning(t('services.noCheckRecords'));
        return;
    }
    currentDetailsServiceId.value = serviceId;
    // 先显示已有数据（即时响应），再从 API 拉取最新完整数据
    currentCheckDetails.value = service.latestCheck || null;
    checkDetailsVisible.value = true;
    try {
        const fresh = await getLatestCheck(serviceId);
        currentCheckDetails.value = fresh;
    } catch (_) {
        if (!currentCheckDetails.value) ElMessage.warning(t('services.noCheckRecords'));
    }
};

// Schedule configuration
const scheduleConfig = ref<ScheduleConfig>({
  type: 'fixed',
  defaultInterval: 60,
  timeRanges: []
});

// Load dependency types
const fetchDependencyTypes = async () => {
  try {
    dependencyTypes.value = await getDependencyTypes();
  } catch (error) {
    console.error('Failed to load dependency types:', error);
  }
};

// 排序处理函数
const handleSort = (column: string) => {
  if (sortBy.value === column) {
    // 如果点击的是当前排序列，切换排序方向
    if (sortOrder.value === 'asc') {
      sortOrder.value = 'desc';
    } else if (sortOrder.value === 'desc') {
      // 取消排序
      sortBy.value = '';
      sortOrder.value = '';
    }
  } else {
    // 如果点击的是新列，设置为升序
    sortBy.value = column;
    sortOrder.value = 'asc';
  }
};

// 获取排序后的服务列表
const filteredServices = computed(() => {
  let filtered = services.value.filter(s => {
    // 如果传入了 filterHostId，则只显示该 host 的服务
    const matchHost = !props.filterHostId || s.host_id === props.filterHostId;
    const matchProject = !filterProject.value || s.project_id === filterProject.value;
    const matchStatus = !filterStatus.value || getLiveStatus(s) === filterStatus.value;
    const matchQuery = !searchQuery.value || 
      s.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      s.host.toLowerCase().includes(searchQuery.value.toLowerCase());
    return matchHost && matchProject && matchStatus && matchQuery;
  });

  // 应用排序
  if (sortBy.value && sortOrder.value) {
    filtered = [...filtered].sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortBy.value) {
        case 'status':
          const statusOrder: Record<string, number> = {
            'down': 0,
            'warning': 1,
            'unknown': 2,
            'up': 3,
            'unmonitored': 4
          };
          aValue = statusOrder[getLiveStatus(a)];
          bValue = statusOrder[getLiveStatus(b)];
          break;

        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;

        case 'project':
          aValue = a.project_name?.toLowerCase() || '';
          bValue = b.project_name?.toLowerCase() || '';
          break;

        case 'lastChecked':
          // 按时间排序，未检查的放最后
          aValue = a.latestCheck?.checked_at ? new Date(a.latestCheck.checked_at).getTime() : 0;
          bValue = b.latestCheck?.checked_at ? new Date(b.latestCheck.checked_at).getTime() : 0;
          break;

        case 'monitoring':
          aValue = a.enabled;
          bValue = b.enabled;
          break;

        case 'alerts':
          aValue = a.alert_enabled;
          bValue = b.alert_enabled;
          break;

        default:
          return 0;
      }

      // 比较值
      if (aValue < bValue) {
        return sortOrder.value === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortOrder.value === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }

  return filtered;
});

// Paginated services
const paginatedServices = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return filteredServices.value.slice(start, end);
});

const fetchServices = async () => {
  loading.value = true;
  // preserve current selection IDs so we can restore after data reload
  const prevSelectedIds = new Set(selectedServices.value.map((s: any) => s.id));
  try {
    const projectId = currentProjectId?.value;
    const hostId = props.filterHostId;
    const data = await getServices(projectId, hostId);
    // Fetch status for each service
    const servicesWithStatus = await Promise.all(data.map(async (s) => {
      // Skip fetching check records for disabled services to avoid 404 errors
      if (!s.enabled) {
        return { ...s, latestStatus: 'unknown', latestCheck: null };
      }
      
      try {
        const check = await getLatestCheck(s.id);
        return { ...s, latestStatus: check.status, latestCheck: check };
      } catch (e) {
        // No check records yet - set status to unknown and no latestCheck
        return { ...s, latestStatus: 'unknown', latestCheck: null };
      }
    }));
    services.value = servicesWithStatus;
    // restore selection: re-select rows whose IDs were previously selected
    if (prevSelectedIds.size > 0 && serviceTableRef.value) {
      await nextTick();
      servicesWithStatus.forEach((row: any) => {
        if (prevSelectedIds.has(row.id)) {
          serviceTableRef.value.toggleRowSelection(row, true);
        }
      });
    }
  } catch (error) {
    ElMessage.error(t('services.msgOperationFailed'));
  } finally {
    loading.value = false;
  }
};

const fetchProjects = async () => {
  try {
    projects.value = await getProjects();
  } catch (error) {
    console.error('Failed to fetch projects:', error);
  }
};

// Fetch all services for cross-project dependency selection
const fetchAllServices = async () => {
  try {
    const data = await getAllServices();
    // Add status info for display
    const servicesWithStatus = await Promise.all(data.map(async (s) => {
      // Skip fetching check records for disabled services to avoid 404 errors
      if (!s.enabled) {
        return { ...s, latestStatus: 'unknown', latestCheck: null };
      }
      
      try {
        const check = await getLatestCheck(s.id);
        return { ...s, latestStatus: check.status, latestCheck: check };
      } catch (e) {
        // No check records yet - set status to unknown and no latestCheck
        return { ...s, latestStatus: 'unknown', latestCheck: null };
      }
    }));
    allServices.value = servicesWithStatus;
  } catch (error) {
    console.error('Failed to fetch all services:', error);
  }
};

const fetchHosts = async () => {
  try {
    hosts.value = await getHosts();
  } catch (error) {
    console.error('Failed to fetch hosts:', error);
  }
};

const formatTime = (isoString: string) => {
  // 处理两种格式：
  // 1. ISO格式（新）: "2026-01-20T14:39:19.000Z"
  // 2. SQLite格式（旧）: "2026-01-20 06:39:19" (需要添加Z表示UTC)
  let dateStr = isoString;
  if (dateStr && !dateStr.includes('T') && !dateStr.includes('Z')) {
    dateStr = dateStr.replace(' ', 'T') + 'Z';  // 转换为ISO UTC格式
  }
  
  const date = new Date(dateStr);
  
  // 显示具体的本地时间: "2026-01-20 14:30:45"
  return date.toLocaleString('zh-CN', { 
    year: 'numeric',
    month: '2-digit', 
    day: '2-digit', 
    hour: '2-digit', 
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
};

const getResponseStatus = (time: number) => {
  if (time > 1000) return 'warning';
  if (time > 5000) return 'exception';
  return 'success';
};

const handleAdd = () => {
  isEdit.value = false;
  isCopy.value = false;
  currentId.value = null;
  wizardDialogVisible.value = true;
};

const handleEdit = (row: Service) => {
  editingService.value = row;
  isEdit.value = true;
  isCopy.value = false;
  currentId.value = row.id;
  wizardDialogVisible.value = true;
};

const handleCopy = (row: Service) => {
  editingService.value = row;
  isEdit.value = false;
  isCopy.value = true;
  currentId.value = row.id;
  wizardDialogVisible.value = true;
  ElMessage.info(t('services.msgCopied'));
};

// Batch operations handlers
const handleSelectionChange = (selection: ServiceWithStatus[]) => {
  selectedServices.value = selection;
};

const clearSelection = () => {
  selectedServices.value = [];
};

const handleBatchEdit = () => {
  // Snapshot selected IDs at dialog open time — decoupled from live table selection
  batchServiceIds.value = selectedServices.value.map((s: any) => s.id);
  // Reset form
  batchEditForm.value = {
    check_interval: null,
    warning_threshold: null,
    error_threshold: null,
    failure_threshold: null,
    risk_level: null,
    enabled: null,
    alert_enabled: null
  };
  batchEditDialogVisible.value = true;
};

const handleToggleMonitoring = async (service: Service) => {
  try {
    const newStatus = service.enabled;
    await api.patch('/services/batch', {
      serviceIds: [service.id],
      updates: { enabled: newStatus }
    });
  } catch (error: any) {
    ElMessage.error(t('services.msgMonitorFailed'));
    // Revert the switch on error
    service.enabled = service.enabled === 1 ? 0 : 1;
  }
};

const handleToggleAlerts = async (service: Service) => {
  try {
    const newStatus = service.alert_enabled;
    await api.patch('/services/batch', {
      serviceIds: [service.id],
      updates: { alert_enabled: newStatus }
    });
  } catch (error: any) {
    ElMessage.error(t('services.msgAlertStatusFailed'));
    // Revert the switch on error
    service.alert_enabled = service.alert_enabled === 1 ? 0 : 1;
  }
};

const handleDelete = (row: Service) => {
  ElMessageBox.confirm(
    t('services.confirmDeleteMsg', { name: row.name }),
    t('services.confirmDeleteTitle'),
    {
      confirmButtonText: t('common.delete'),
      cancelButtonText: t('common.cancel'),
      type: 'warning',
      confirmButtonClass: 'el-button--danger'
    }
  ).then(async () => {
    try {
      await deleteService(row.id);
      ElMessage.success(t('services.msgDeleteDone'));
      fetchServices();
    } catch (error) {
      ElMessage.error(t('services.msgDeleteFailed'));
    }
  }).catch(() => {
    // User cancelled
  });
};

const handleBatchDelete = () => {
  ElMessageBox.confirm(
    t('services.confirmBatchDeleteMsg', { n: selectedServices.value.length }),
    t('services.confirmBatchDeleteTitle'),
    {
      confirmButtonText: t('common.delete'),
      cancelButtonText: t('common.cancel'),
      type: 'warning',
      confirmButtonClass: 'el-button--danger'
    }
  ).then(async () => {
    try {
      const promises = selectedServices.value.map(service =>
        deleteService(service.id)
      );
      await Promise.all(promises);
      ElMessage.success(t('services.msgDeleteDone'));
      await fetchServices();
      clearSelection();
    } catch (error: any) {
      ElMessage.error(t('services.msgDeleteFailed'));
    }
  }).catch(() => {
    // User cancelled
  });
};

const submitBatchEdit = async () => {
  try {
    // Filter out null values
    const updates: any = {};
    if (batchEditForm.value.check_interval !== null) updates.check_interval = batchEditForm.value.check_interval;
    if (batchEditForm.value.warning_threshold !== null) updates.warning_threshold = batchEditForm.value.warning_threshold;
    if (batchEditForm.value.error_threshold !== null) updates.error_threshold = batchEditForm.value.error_threshold;
    if (batchEditForm.value.failure_threshold !== null) updates.failure_threshold = batchEditForm.value.failure_threshold;
    if (batchEditForm.value.risk_level !== null) updates.risk_level = batchEditForm.value.risk_level;
    if (batchEditForm.value.enabled !== null) updates.enabled = batchEditForm.value.enabled ? 1 : 0;
    if (batchEditForm.value.alert_enabled !== null) updates.alert_enabled = batchEditForm.value.alert_enabled ? 1 : 0;
    
    if (Object.keys(updates).length === 0) {
      ElMessage.warning(t('services.msgBatchSelectField'));
      return;
    }
    
    const serviceIds = batchServiceIds.value;
    await api.patch('/services/batch', { serviceIds, updates });
    
    ElMessage.success(t('services.msgUpdated'));
    batchEditDialogVisible.value = false;
    await fetchServices();
    clearSelection();
  } catch (error: any) {
    ElMessage.error(t('services.msgOperationFailed'));
  }
};

// Handle wizard submit
const handleWizardSubmit = async (submitData: any, dependencies: any[]) => {
  try {
    // Prepare data
    const data: any = { ...submitData };
    
    // Handle HTTP/HTTPS config
    if (data.http_config && typeof data.http_config === 'object') {
      data.http_config = JSON.stringify(data.http_config);
    }
    
    // Handle script config
    if (data.script_config && typeof data.script_config === 'object') {
      data.script_config = JSON.stringify(data.script_config);
    }
    
    // Handle file config
    if (data.file_config && typeof data.file_config === 'object') {
      data.file_config = JSON.stringify(data.file_config);
    }
    
    // Handle schedule config
    const scheduleData = data.schedule_config || scheduleConfig.value;
    delete data.schedule_config;
    
    let serviceId: string;
    
    if (isEdit.value && currentId.value) {
      await updateService(currentId.value, data);
      serviceId = currentId.value;
      ElMessage.success(t('services.msgUpdated'));
      
      // Handle dependencies for edit mode: delete removed, create new
      const existingDeps = dependencies.filter(d => d.isExisting && d.id);
      const newDeps = dependencies.filter(d => !d.isExisting);
      const existingDepIds = existingDeps.map(d => d.id);
      
      // Get current dependencies from DB to find which ones to delete
      const currentDeps = await getServiceDependencies(serviceId);
      const currentDepIds = currentDeps.dependsOn.filter((d: any) => d.target_service_id && !d.target_resource_id).map((d: any) => d.id);
      
      // Delete dependencies that are no longer in the list
      for (const depId of currentDepIds) {
        if (!existingDepIds.includes(depId)) {
          try {
            await deleteDependency(depId);
          } catch (e) {
            console.error('Failed to delete dependency:', e);
          }
        }
      }
      
      // Create new dependencies
      for (const dep of newDeps) {
        await createDependency({
          source_service_id: serviceId,
          target_service_id: dep.target_service_id,
          dependency_type: dep.dependency_type,
          risk_level: dep.risk_level
        });
      }
    } else {
      const created = await createService(data);
      serviceId = created.id;
      ElMessage.success(t('services.msgCreated'));
      
      // Create all dependencies for new service
      for (const dep of dependencies) {
        await createDependency({
          source_service_id: serviceId,
          target_service_id: dep.target_service_id,
          dependency_type: dep.dependency_type,
          risk_level: dep.risk_level
        });
      }
    }
    
    // Set schedule configuration
    try {
      await axios.put(`/api/services/${serviceId}/schedule`, scheduleData);
    } catch (scheduleError: any) {
      console.error('Failed to set schedule configuration:', scheduleError);
      ElMessage.warning(t('services.msgScheduleFailed'));
    }
    
    wizardDialogVisible.value = false;
    fetchServices();
    fetchAllServices();
  } catch (error: any) {
    if (error?.response?.data?.code === 'DUPLICATE_NAME') {
      ElMessage.error(t('services.msgNameExists'));
    } else {
      ElMessage.error(error?.response?.data?.error || t('services.msgOperationFailed'));
    }
  }
};

// Handle host created from wizard
const handleHostCreated = (newHost: any) => {
  // Add the new host to the hosts list
  hosts.value.push(newHost);
};

const handleExport = async () => {
  try {
    const response = await axios.get('/api/services/export', {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'services.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    ElMessage.error(t('services.msgExportFailed'));
  }
};

const handleImport = async (file: File) => {
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const json = JSON.parse(e.target?.result as string);
      await axios.post('/api/services/import', json);
      ElMessage.success(t('services.msgImportSuccess'));
      fetchServices();
    } catch (error) {
      ElMessage.error(t('services.msgImportFailed'));
    }
  };
  reader.readAsText(file);
  return false;
};

// Load General Settings
const loadGeneralSettings = async () => {
  try {
    const response = await axios.get('/api/config/general');
    generalSettings.value = response.data;
  } catch (error) {
    console.error('Failed to load general settings:', error);
  }
};

onMounted(async () => {
  window.addEventListener('resize', _onWindowResize);
  loadGeneralSettings();
  const servicesReady = fetchServices();
  fetchProjects();
  fetchHosts();
  fetchDependencyTypes();
  fetchAllServices();  // Fetch all services for cross-project dependency selection

  // SSE: subscribe to real-time check result updates
  const token = authUtils.getToken();
  const apiBase = (api.defaults.baseURL || '/api').replace(/\/$/, '');
  sseSource = new EventSource(`${apiBase}/checks/events${token ? '?token=' + encodeURIComponent(token) : ''}`);
  sseSource.onmessage = (e) => {
    try {
      const event = JSON.parse(e.data) as {
        serviceId: string;
        status: string;
        responseTime: number | null;
        errorMessage: string | null;
        checkedAt: string;
      };
      const svc = services.value.find(s => s.id === event.serviceId);
      if (svc) {
        const liveData = {
          latestStatus: event.status,
          latestCheck: {
            status: event.status,
            response_time: event.responseTime,
            error_message: event.errorMessage,
            checked_at: event.checkedAt,
          },
        };
        // Use toRaw to bypass Vue reactivity → el-table deep watcher NOT triggered → selection preserved
        const raw = toRaw(svc);
        raw.latestStatus = event.status;
        if (raw.latestCheck) {
          raw.latestCheck.status = event.status;
          raw.latestCheck.response_time = event.responseTime;
          raw.latestCheck.error_message = event.errorMessage;
          raw.latestCheck.checked_at = event.checkedAt;
        } else {
          raw.latestCheck = liveData.latestCheck;
        }
        // Update liveStatus map (reactive) → triggers only the affected row cells to re-render
        liveStatus.set(event.serviceId, liveData);
        // 若对话框正在显示该服务，重新拉取完整 check 数据（含 stdout/details 等）
        if (checkDetailsVisible.value && currentDetailsServiceId.value === event.serviceId) {
          getLatestCheck(event.serviceId).then(full => {
            currentCheckDetails.value = full;
            if (svc) svc.latestCheck = full;
          }).catch(() => {});
        }
        // 通知 ProjectsView / ProjectSelector 更新项目状态统计（节流 2s）
        throttledNotifyProjects();
      }
    } catch (_) {}
  };

  // Only auto-open dialog from query params in standalone mode (not embedded)
  // When embedded (filterHostId prop exists), ignore query params
  if (!props.filterHostId) {
    // Check if there's a host_id query parameter to trigger "Add Service"
    const hostId = route.query.host_id as string;
    const editId = route.query.edit as string;
    
    if (editId) {
      await servicesReady;
      if (route.path !== '/services' || route.query.edit !== editId) return;
      try {
        const service = services.value.find(s => s.id === editId) || await getService(editId);
        if (route.path !== '/services' || route.query.edit !== editId) return;
        if (currentProjectId?.value && String(currentProjectId.value) !== service.project_id) {
          setCurrentProject?.(service.project_id || null);
        }
        await handleEdit(service);
      } catch (error) {
        console.error('Failed to open service editor:', error);
        ElMessage.error(t('services.msgOperationFailed'));
      }
    } else if (hostId) {
      // Add mode - wait for hosts to be loaded before opening dialog
      setTimeout(() => {
        handleAdd();
      }, 500);
    }
  }
});

// Watch for project changes and reload services
watch(() => currentProjectId?.value, () => {
  fetchServices();
});
</script>

<style scoped>
.service-list {
  padding: 0;
}

.stats-row {
  margin-bottom: 20px;
  row-gap: 12px;
}
.stats-row > .service-stat-column {
  flex: 1 0 180px;
  max-width: 100%;
}
.stat-card {
  background: #fff;
  border-radius: 4px;
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 1px 2px 0 rgba(0,0,0,0.05);
  transition: all 0.3s;
  height: 100px;
  box-sizing: border-box;
}
.stat-card:hover {
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  transform: translateY(-2px);
}
.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.stat-info {
  text-align: right;
}
.stat-label {
  color: #909399;
  font-size: 14px;
  margin-bottom: 5px;
}
.stat-value {
  color: #303133;
  font-size: 24px;
  font-weight: 600;
}
.stat-detail {
  color: #909399;
  font-size: 11px;
  margin-top: 4px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.card-title {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
}
.filter-bar {
  margin-bottom: 20px;
  display: flex;
  gap: 15px;
}
.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
.dependencies-table {
  background: #f9fafb;
  border-radius: 8px;
  padding: 10px;
}
.dependencies-table :deep(.el-table) {
  background: transparent;
}
.dependencies-table :deep(.el-table__header-wrapper th) {
  background: transparent;
}
.dependencies-table :deep(.el-table__row) {
  background: transparent;
}

/* Batch Operations Styles */
.batch-actions-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px;
  background: linear-gradient(135deg, #e6f4ff 0%, #f0f9ff 100%);
  border: 1px solid #91caff;
  border-radius: 8px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(24, 144, 255, 0.08);
  min-height: 52px;
}

.batch-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  min-width: 180px;
}

.batch-icon {
  font-size: 18px;
  color: #1890ff;
}

.batch-count {
  font-size: 20px;
  font-weight: 700;
  color: #1890ff;
  min-width: 24px;
  text-align: center;
}

.batch-text {
  font-size: 14px;
  color: #595959;
  font-weight: 500;
  white-space: nowrap;
}

.batch-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}

.batch-buttons .el-button {
  min-width: 90px;
}

/* Responsive design for batch actions */
@media (max-width: 1024px) {
  .batch-actions-bar {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }
  
  .batch-info {
    justify-content: center;
  }
  
  .batch-buttons {
    justify-content: center;
  }
}

@media (max-width: 768px) {
  .batch-buttons .button-text {
    display: none;
  }
  
  .batch-buttons .el-button {
    min-width: auto;
    padding: 8px 12px;
  }
}

/* Sortable header styles */
.interval-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #ecf5ff;
  color: #409eff;
  border-radius: 12px;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 600;
}

.threshold-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  line-height: 1.4;
}

.thr-row {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
}

.thr-warn { color: #e6a23c; }
.thr-error { color: #f56c6c; }
.thr-trigger {
  color: #409eff;
  padding-top: 3px;
  border-top: 1px dashed #e8ecef;
  margin-top: 2px;
}

.thr-lbl {
  color: #909399;
  font-size: 10px;
  min-width: 12px;
}

.thr-lbl-t { color: #409eff; }

.sortable-header {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  user-select: none;
  transition: color 0.2s;
}

.sortable-header:hover {
  color: #409eff;
}

.sort-icon {
  display: inline-flex;
  align-items: center;
  font-size: 14px;
  color: #409eff;
}

.sort-icon-inactive {
  color: #c0c4cc;
  opacity: 0.6;
}

.sortable-header:hover .sort-icon-inactive {
  opacity: 1;
}
</style>

<!-- Global styles for select dropdown (teleported to body) -->
<style>
/* Dependency service selector styles - must be global since dropdown is teleported */
.el-select-dropdown .el-select-group__title {
  font-weight: 600 !important;
  font-size: 13px !important;
  color: #303133 !important;
  background: #f5f7fa !important;
  padding: 8px 12px !important;
}

.el-select-dropdown .el-select-group .el-select-dropdown__item {
  padding-left: 28px !important;
  font-size: 12px !important;
  color: #606266 !important;
}

.el-select-dropdown .el-select-group .el-select-dropdown__item:hover,
.el-select-dropdown .el-select-group .el-select-dropdown__item.is-hovering {
  background: #ecf5ff !important;
}

.el-select-dropdown .coming-soon-group .el-select-group__title,
.el-select-dropdown .coming-soon-option {
  color: #bfbfbf !important;
}
</style>
