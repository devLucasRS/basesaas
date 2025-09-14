import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Grid,
  Chip,
  Avatar,
  Paper
} from '@mui/material';
import {
  Business,
  People,
  AdminPanelSettings,
  SupervisorAccount,
  Person
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import UsersTable from './UsersTable';
import TenantsTable from './TenantsTable';

const Dashboard = () => {
  const { user, isSuperAdmin, isAdmin, isManagerOrAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  const getRoleInfo = (role) => {
    const roleMap = {
      super_admin: { label: 'Super Admin', color: 'error', icon: AdminPanelSettings },
      admin: { label: 'Admin', color: 'warning', icon: SupervisorAccount },
      manager: { label: 'Manager', color: 'info', icon: Person },
      user: { label: 'User', color: 'default', icon: Person }
    };
    return roleMap[role] || roleMap.user;
  };

  const roleInfo = getRoleInfo(user?.role);
  const RoleIcon = roleInfo.icon;

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Dashboard
        </Typography>
        <Typography variant="subtitle1" color="text.secondary">
          Bem-vindo, {user?.firstName} {user?.lastName}
        </Typography>
      </Box>

      {/* User Info Card */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Grid container spacing={3} alignItems="center">
            <Grid item>
              <Avatar sx={{ width: 80, height: 80, bgcolor: 'primary.main' }}>
                <RoleIcon sx={{ fontSize: 40 }} />
              </Avatar>
            </Grid>
            <Grid item xs>
              <Typography variant="h5" gutterBottom>
                {user?.firstName} {user?.lastName}
              </Typography>
              <Typography variant="body1" color="text.secondary" gutterBottom>
                {user?.email}
              </Typography>
              <Chip
                label={roleInfo.label}
                color={roleInfo.color}
                variant="outlined"
                sx={{ mt: 1 }}
              />
              {user?.tenantName && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    <Business sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }} />
                    {user.tenantName}
                  </Typography>
                </Box>
              )}
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Permissions Info */}
      <Paper sx={{ p: 2, mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Suas Permissões
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <People sx={{ mr: 1, color: isManagerOrAdmin() ? 'success.main' : 'grey.400' }} />
              <Typography variant="body2">
                Visualizar Usuários: {isManagerOrAdmin() ? 'Sim' : 'Não'}
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Business sx={{ mr: 1, color: isSuperAdmin() ? 'success.main' : 'grey.400' }} />
              <Typography variant="body2">
                Gerenciar Tenants: {isSuperAdmin() ? 'Sim' : 'Não'}
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <AdminPanelSettings sx={{ mr: 1, color: isAdmin() ? 'success.main' : 'grey.400' }} />
              <Typography variant="body2">
                Administrar Sistema: {isAdmin() ? 'Sim' : 'Não'}
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <SupervisorAccount sx={{ mr: 1, color: isSuperAdmin() ? 'success.main' : 'grey.400' }} />
              <Typography variant="body2">
                Super Admin: {isSuperAdmin() ? 'Sim' : 'Não'}
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Content based on permissions */}
      {isManagerOrAdmin() && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h5" gutterBottom>
            Usuários
          </Typography>
          <UsersTable />
        </Box>
      )}

      {isSuperAdmin() && (
        <Box>
          <Typography variant="h5" gutterBottom>
            Tenants
          </Typography>
          <TenantsTable />
        </Box>
      )}

      {!isManagerOrAdmin() && !isSuperAdmin() && (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            Você tem acesso básico ao sistema.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Entre em contato com um administrador para obter mais permissões.
          </Typography>
        </Paper>
      )}
    </Container>
  );
};

export default Dashboard;
