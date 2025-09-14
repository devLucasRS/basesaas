import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  FormControlLabel,
  Checkbox,
  Button,
  Alert,
  CircularProgress,
  Chip,
  Divider,
  Paper,
  Tabs,
  Tab,
  IconButton,
  Tooltip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Badge,
  Switch,
  Stack,
  Avatar,
  CardHeader,
  CardActions,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel
} from '@mui/material';
import {
  Security as SecurityIcon,
  AdminPanelSettings as AdminIcon,
  SupervisorAccount as ManagerIcon,
  Person as UserIcon,
  Save as SaveIcon,
  ExpandMore as ExpandMoreIcon,
  Refresh as RefreshIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  Group as GroupIcon,
  Settings as SettingsIcon,
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  Business as BusinessIcon
} from '@mui/icons-material';
import { useNotification } from '../../contexts/NotificationContext';
import permissionService from '../../services/permissionService';

const PermissionsPage = () => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [permissions, setPermissions] = useState([]);
  const [rolePermissions, setRolePermissions] = useState({});
  const [selectedRole, setSelectedRole] = useState('admin');
  const [error, setError] = useState('');
  const [expandedSections, setExpandedSections] = useState({});
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [showOnlyChanges, setShowOnlyChanges] = useState(false);
  const [originalPermissions, setOriginalPermissions] = useState({});
  const { showSuccess, showError } = useNotification();

  const roles = [
    { value: 'super_admin', label: 'Super Admin', icon: <SecurityIcon />, color: 'error' },
    { value: 'admin', label: 'Admin', icon: <AdminIcon />, color: 'warning' },
    { value: 'manager', label: 'Manager', icon: <ManagerIcon />, color: 'info' },
    { value: 'user', label: 'User', icon: <UserIcon />, color: 'default' }
  ];

  useEffect(() => {
    loadPermissions();
  }, []);

  useEffect(() => {
    if (permissions.length > 0) {
      loadRolePermissions(selectedRole);
    }
  }, [selectedRole, permissions]);

  const loadPermissions = async () => {
    setLoading(true);
    try {
      const result = await permissionService.getPermissions();
      if (result.success) {
        setPermissions(result.permissions);
      } else {
        setError(result.error);
        showError(result.error);
      }
    } catch (error) {
      const errorMessage = 'Erro ao carregar permissões';
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const loadRolePermissions = async (role) => {
    try {
      const result = await permissionService.getRolePermissions(role);
      if (result.success) {
        const permissionsMap = {};
        result.rolePermissions.forEach(rp => {
          permissionsMap[rp.id] = rp.granted || false;
        });
        setRolePermissions(permissionsMap);
        setOriginalPermissions({ ...permissionsMap }); // Save original state
      } else {
        showError(result.error);
      }
    } catch (error) {
      showError('Erro ao carregar permissões do papel');
    }
  };

  const handlePermissionChange = (permissionId, granted) => {
    setRolePermissions(prev => ({
      ...prev,
      [permissionId]: granted
    }));
  };

  const handleSavePermissions = async () => {
    setSaving(true);
    try {
      const permissionsToSave = permissions.map(permission => ({
        permissionId: permission.id,
        granted: rolePermissions[permission.id] || false
      }));

      const result = await permissionService.updateRolePermissions(selectedRole, permissionsToSave);
      if (result.success) {
        setOriginalPermissions({ ...rolePermissions }); // Update original state
        showSuccess('Permissões salvas com sucesso!');
      } else {
        showError(result.error);
      }
    } catch (error) {
      showError('Erro ao salvar permissões');
    } finally {
      setSaving(false);
    }
  };

  // Group permissions by resource
  const groupedPermissions = permissions.reduce((acc, permission) => {
    if (!acc[permission.resource]) {
      acc[permission.resource] = [];
    }
    acc[permission.resource].push(permission);
    return acc;
  }, {});

  const getResourceLabel = (resource) => {
    const labels = {
      dashboard: 'Dashboard',
      users: 'Usuários',
      tenants: 'Tenants',
      settings: 'Configurações',
      permissions: 'Permissões'
    };
    return labels[resource] || resource;
  };

  const getActionLabel = (action) => {
    const labels = {
      read: 'Visualizar',
      create: 'Criar',
      update: 'Editar',
      delete: 'Excluir'
    };
    return labels[action] || action;
  };

  const getResourceIcon = (resource) => {
    const icons = {
      dashboard: <DashboardIcon />,
      users: <PeopleIcon />,
      tenants: <BusinessIcon />,
      settings: <SettingsIcon />,
      permissions: <SecurityIcon />
    };
    return icons[resource] || <SettingsIcon />;
  };

  const getActionIcon = (action) => {
    const icons = {
      read: <VisibilityIcon />,
      create: <AddIcon />,
      update: <EditIcon />,
      delete: <CancelIcon />
    };
    return icons[action] || <SettingsIcon />;
  };

  const hasChanges = () => {
    return Object.keys(rolePermissions).some(key => 
      rolePermissions[key] !== originalPermissions[key]
    );
  };

  const getChangedPermissionsCount = () => {
    return Object.keys(rolePermissions).filter(key => 
      rolePermissions[key] !== originalPermissions[key]
    ).length;
  };

  const handleSectionToggle = (resource) => {
    setExpandedSections(prev => ({
      ...prev,
      [resource]: !prev[resource]
    }));
  };

  const handleRefresh = () => {
    loadPermissions();
    loadRolePermissions(selectedRole);
  };

  const isPermissionChanged = (permissionId) => {
    return rolePermissions[permissionId] !== originalPermissions[permissionId];
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <Stack alignItems="center" spacing={2}>
          <CircularProgress size={60} />
          <Typography variant="h6" color="text.secondary">
            Carregando permissões...
          </Typography>
        </Stack>
      </Box>
    );
  }

  return (
    <Box sx={{ 
      width: '100%',
      p: { xs: 1, sm: 1 }
    }}>
      {/* Header Section */}
      <Card elevation={0} sx={{ mb: 4, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
        <CardContent>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Box display="flex" alignItems="center">
              <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', mr: 2, width: 56, height: 56 }}>
                <SecurityIcon sx={{ fontSize: 32 }} />
              </Avatar>
              <Box>
                <Typography variant="h4" component="h1" fontWeight="bold">
                  Gerenciamento de Permissões
                </Typography>
                <Typography variant="body1" sx={{ opacity: 0.9, mt: 0.5 }}>
                  Configure permissões granulares por nível de acesso
                </Typography>
              </Box>
            </Box>
            <Tooltip title="Atualizar dados">
              <IconButton onClick={handleRefresh} sx={{ color: 'white' }}>
                <RefreshIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid item xs={6} sm={3}>
          <Card sx={{ textAlign: 'center', height: '100%' }}>
            <CardContent sx={{ p: 2 }}>
              <GroupIcon sx={{ fontSize: 32, color: 'primary.main', mb: 1 }} />
              <Typography variant="h5" color="primary">
                {roles.length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Níveis de Acesso
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ textAlign: 'center', height: '100%' }}>
            <CardContent sx={{ p: 2 }}>
              <SecurityIcon sx={{ fontSize: 32, color: 'success.main', mb: 1 }} />
              <Typography variant="h5" color="success.main">
                {permissions.length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Permissões Totais
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ textAlign: 'center', height: '100%' }}>
            <CardContent sx={{ p: 2 }}>
              <SettingsIcon sx={{ fontSize: 32, color: 'info.main', mb: 1 }} />
              <Typography variant="h5" color="info.main">
                {Object.keys(groupedPermissions).length}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Recursos
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ textAlign: 'center', height: '100%' }}>
            <CardContent sx={{ p: 2 }}>
              <WarningIcon sx={{ fontSize: 32, color: hasChanges() ? 'warning.main' : 'text.disabled', mb: 1 }} />
              <Typography variant="h5" color={hasChanges() ? 'warning.main' : 'text.disabled'}>
                {getChangedPermissionsCount()}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Alterações Pendentes
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Role Selection */}
      <Card sx={{ mb: 4 }}>
        <CardHeader
          title="Selecionar Nível de Acesso"
          subheader="Escolha o papel para configurar suas permissões"
          avatar={<GroupIcon />}
        />
        <CardContent>
          <Grid container spacing={2}>
            {roles.map((role) => (
              <Grid item xs={6} sm={3} key={role.value}>
                <Card 
                  sx={{ 
                    cursor: 'pointer',
                    border: selectedRole === role.value ? 2 : 1,
                    borderColor: selectedRole === role.value ? 'primary.main' : 'divider',
                    transition: 'all 0.3s ease',
                    '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 }
                  }}
                  onClick={() => setSelectedRole(role.value)}
                >
                  <CardContent sx={{ textAlign: 'center', p: 2 }}>
                    <Avatar sx={{ bgcolor: `${role.color}.main`, mx: 'auto', mb: 1, width: 48, height: 48 }}>
                      {role.icon}
                    </Avatar>
                    <Typography variant="subtitle1" gutterBottom>
                      {role.label}
                    </Typography>
                    <Chip 
                      label={selectedRole === role.value ? 'Selecionado' : 'Selecionar'}
                      color={selectedRole === role.value ? 'primary' : 'default'}
                      size="small"
                    />
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* Permissions Configuration */}
      <Card>
        <CardHeader
          title={
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Box display="flex" alignItems="center">
                <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                  {roles.find(r => r.value === selectedRole)?.icon}
                </Avatar>
                <Box>
                  <Typography variant="h6">
                    Permissões: {roles.find(r => r.value === selectedRole)?.label}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Configure as permissões para este nível de acesso
                  </Typography>
                </Box>
              </Box>
              <Stack direction="row" spacing={2}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={showOnlyChanges}
                      onChange={(e) => setShowOnlyChanges(e.target.checked)}
                      size="small"
                    />
                  }
                  label="Mostrar apenas alterações"
                />
                <Button
                  variant="contained"
                  startIcon={<SaveIcon />}
                  onClick={handleSavePermissions}
                  disabled={saving || !hasChanges()}
                  color={hasChanges() ? 'primary' : 'inherit'}
                >
                  {saving ? <CircularProgress size={20} /> : 'Salvar Alterações'}
                </Button>
              </Stack>
            </Box>
          }
        />
        <CardContent>
          <Stack spacing={3}>
            {Object.entries(groupedPermissions).map(([resource, resourcePermissions]) => {
              const hasChangesInResource = resourcePermissions.some(p => isPermissionChanged(p.id));
              const shouldShow = !showOnlyChanges || hasChangesInResource;
              
              if (!shouldShow) return null;

              return (
                <Accordion 
                  key={resource} 
                  expanded={expandedSections[resource] !== false}
                  onChange={() => handleSectionToggle(resource)}
                  sx={{ 
                    border: 1, 
                    borderColor: 'divider',
                    '&:before': { display: 'none' }
                  }}
                >
                  <AccordionSummary
                    expandIcon={<ExpandMoreIcon />}
                    sx={{ 
                      bgcolor: 'grey.50',
                      '&:hover': { bgcolor: 'grey.100' }
                    }}
                  >
                    <Box display="flex" alignItems="center" width="100%">
                      <Avatar sx={{ bgcolor: 'primary.main', mr: 2, width: 32, height: 32 }}>
                        {getResourceIcon(resource)}
                      </Avatar>
                      <Box flexGrow={1}>
                        <Typography variant="h6">
                          {getResourceLabel(resource)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {resourcePermissions.length} permissões disponíveis
                          {hasChangesInResource && (
                            <Chip 
                              label={`${resourcePermissions.filter(p => isPermissionChanged(p.id)).length} alteradas`}
                              color="warning"
                              size="small"
                              sx={{ ml: 1 }}
                            />
                          )}
                        </Typography>
                      </Box>
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Grid container spacing={2}>
                      {resourcePermissions.map((permission) => {
                        const isChanged = isPermissionChanged(permission.id);
                        const isGranted = rolePermissions[permission.id] || false;
                        
                        return (
                          <Grid item xs={12} sm={6} md={4} key={permission.id}>
                            <Paper 
                              sx={{ 
                                p: 2,
                                border: 1,
                                borderColor: isChanged ? 'warning.main' : 'divider',
                                bgcolor: isChanged ? 'warning.50' : 'background.paper',
                                transition: 'all 0.2s ease'
                              }}
                            >
                              <Box display="flex" alignItems="center" mb={1}>
                                <Avatar sx={{ bgcolor: 'primary.main', mr: 1, width: 24, height: 24 }}>
                                  {getActionIcon(permission.action)}
                                </Avatar>
                                <Typography variant="subtitle2" flexGrow={1}>
                                  {getActionLabel(permission.action)}
                                </Typography>
                                {isChanged && (
                                  <Tooltip title="Permissão alterada">
                                    <WarningIcon color="warning" fontSize="small" />
                                  </Tooltip>
                                )}
                              </Box>
                              
                              {permission.description && (
                                <Typography variant="caption" color="text.secondary" display="block" mb={2}>
                                  {permission.description}
                                </Typography>
                              )}
                              
                              <FormControlLabel
                                control={
                                  <Switch
                                    checked={isGranted}
                                    onChange={(e) => handlePermissionChange(permission.id, e.target.checked)}
                                    color="primary"
                                  />
                                }
                                label={isGranted ? 'Permitido' : 'Negado'}
                                sx={{ 
                                  '& .MuiFormControlLabel-label': {
                                    fontSize: '0.875rem',
                                    color: isGranted ? 'success.main' : 'error.main'
                                  }
                                }}
                              />
                            </Paper>
                          </Grid>
                        );
                      })}
                    </Grid>
                  </AccordionDetails>
                </Accordion>
              );
            })}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
};

export default PermissionsPage;
