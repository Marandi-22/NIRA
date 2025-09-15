import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  ActivityIndicator
} from 'react-native';
import { FirebaseService, Issue, IssueStatus, IssueCategory } from '@/services/firebase';

const { width } = Dimensions.get('window');

interface DashboardStats {
  totalIssues: number;
  activeIssues: number;
  resolvedIssues: number;
  averageResolutionTime: number;
  categoryBreakdown: Record<string, number>;
  statusBreakdown: Record<string, number>;
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentIssues, setRecentIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedWard, setSelectedWard] = useState<string>('all');
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>('week');

  useEffect(() => {
    loadDashboardData();
  }, [selectedWard, selectedTimeframe]);

  const loadDashboardData = async () => {
    try {
      const [dashboardStats] = await Promise.all([
        FirebaseService.getDashboardStats(),
      ]);

      setStats(dashboardStats);

      // Load recent issues for preview
      // You might want to implement filtering by ward here
      // For now, we'll show placeholder data
      setRecentIssues([]);

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  const getStatusColor = (status: IssueStatus): string => {
    const colors = {
      [IssueStatus.REPORTED]: '#F59E0B',
      [IssueStatus.VERIFIED]: '#3B82F6',
      [IssueStatus.ASSIGNED]: '#8B5CF6',
      [IssueStatus.IN_PROGRESS]: '#06B6D4',
      [IssueStatus.COMPLETED]: '#10B981',
      [IssueStatus.REJECTED]: '#EF4444',
      [IssueStatus.ESCALATED]: '#DC2626'
    };
    return colors[status] || '#6B7280';
  };

  const getCategoryIcon = (category: IssueCategory): string => {
    const icons = {
      [IssueCategory.POTHOLE]: '🕳️',
      [IssueCategory.GARBAGE]: '🗑️',
      [IssueCategory.STREETLIGHT]: '💡',
      [IssueCategory.WATER_SUPPLY]: '💧',
      [IssueCategory.DRAINAGE]: '🚰',
      [IssueCategory.TRAFFIC]: '🚦',
      [IssueCategory.NOISE_POLLUTION]: '🔊',
      [IssueCategory.ILLEGAL_CONSTRUCTION]: '🏗️',
      [IssueCategory.OTHER]: '📋'
    };
    return icons[category] || '📋';
  };

  const formatResolutionTime = (hours: number): string => {
    if (hours < 24) {
      return `${Math.round(hours)}h`;
    } else {
      return `${Math.round(hours / 24)}d`;
    }
  };

  const renderStatCard = (title: string, value: string | number, subtitle?: string, color: string = '#1E3A8A') => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statTitle}>{title}</Text>
      {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
    </View>
  );

  const renderCategoryChart = () => {
    if (!stats?.categoryBreakdown) return null;

    const categories = Object.entries(stats.categoryBreakdown);
    const maxCount = Math.max(...categories.map(([, count]) => count));

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Issues by Category</Text>
        {categories.map(([category, count]) => {
          const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
          return (
            <View key={category} style={styles.chartRow}>
              <View style={styles.chartLabel}>
                <Text style={styles.chartIcon}>{getCategoryIcon(category as IssueCategory)}</Text>
                <Text style={styles.chartText}>{category.replace('_', ' ')}</Text>
              </View>
              <View style={styles.chartBarContainer}>
                <View
                  style={[
                    styles.chartBar,
                    { width: `${percentage}%` }
                  ]}
                />
                <Text style={styles.chartCount}>{count}</Text>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  const renderStatusBreakdown = () => {
    if (!stats?.statusBreakdown) return null;

    return (
      <View style={styles.statusContainer}>
        <Text style={styles.chartTitle}>Current Status</Text>
        <View style={styles.statusGrid}>
          {Object.entries(stats.statusBreakdown).map(([status, count]) => (
            <View key={status} style={styles.statusItem}>
              <View
                style={[
                  styles.statusIndicator,
                  { backgroundColor: getStatusColor(status as IssueStatus) }
                ]}
              />
              <Text style={styles.statusText}>{status.replace('_', ' ')}</Text>
              <Text style={styles.statusCount}>{count}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  if (loading && !stats) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>NIRA Dashboard</Text>
        <Text style={styles.subtitle}>Real-time civic issue tracking</Text>
      </View>

      {/* Filters */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedWard === 'all' && styles.filterButtonActive
            ]}
            onPress={() => setSelectedWard('all')}
          >
            <Text style={[
              styles.filterText,
              selectedWard === 'all' && styles.filterTextActive
            ]}>All Wards</Text>
          </TouchableOpacity>
          {/* Add more ward options here */}
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedWard === 'ward-1' && styles.filterButtonActive
            ]}
            onPress={() => setSelectedWard('ward-1')}
          >
            <Text style={[
              styles.filterText,
              selectedWard === 'ward-1' && styles.filterTextActive
            ]}>Ward 1</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Key Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statsRow}>
          {renderStatCard(
            'Total Issues',
            stats?.totalIssues || 0,
            'All time',
            '#1E3A8A'
          )}
          {renderStatCard(
            'Active Issues',
            stats?.activeIssues || 0,
            'Pending resolution',
            '#F59E0B'
          )}
        </View>
        <View style={styles.statsRow}>
          {renderStatCard(
            'Resolved Issues',
            stats?.resolvedIssues || 0,
            'Completed',
            '#10B981'
          )}
          {renderStatCard(
            'Avg Resolution',
            stats?.averageResolutionTime ? formatResolutionTime(stats.averageResolutionTime) : 'N/A',
            'Response time',
            '#8B5CF6'
          )}
        </View>
      </View>

      {/* Performance Indicators */}
      <View style={styles.performanceContainer}>
        <Text style={styles.sectionTitle}>Performance Metrics</Text>
        <View style={styles.performanceGrid}>
          <View style={styles.performanceItem}>
            <Text style={styles.performanceValue}>
              {stats?.resolvedIssues && stats?.totalIssues
                ? Math.round((stats.resolvedIssues / stats.totalIssues) * 100)
                : 0}%
            </Text>
            <Text style={styles.performanceLabel}>Resolution Rate</Text>
          </View>
          <View style={styles.performanceItem}>
            <Text style={styles.performanceValue}>
              {stats?.activeIssues && stats?.totalIssues
                ? Math.round((stats.activeIssues / stats.totalIssues) * 100)
                : 0}%
            </Text>
            <Text style={styles.performanceLabel}>Active Issues</Text>
          </View>
          <View style={styles.performanceItem}>
            <Text style={[styles.performanceValue, { color: '#10B981' }]}>↗</Text>
            <Text style={styles.performanceLabel}>Trend</Text>
          </View>
        </View>
      </View>

      {/* Category Breakdown */}
      {renderCategoryChart()}

      {/* Status Breakdown */}
      {renderStatusBreakdown()}

      {/* Quick Actions */}
      <View style={styles.actionsContainer}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <TouchableOpacity style={styles.actionButton}>
          <Text style={styles.actionButtonText}>📊 View Ward Reports</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton}>
          <Text style={styles.actionButtonText}>📈 Download Analytics</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton}>
          <Text style={styles.actionButtonText}>🎯 Set SLA Alerts</Text>
        </TouchableOpacity>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Last updated: {new Date().toLocaleString()}
        </Text>
        <Text style={styles.footerText}>
          Data is updated in real-time
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  loadingText: {
    marginTop: 10,
    color: '#6B7280',
    fontSize: 16,
  },
  header: {
    padding: 20,
    backgroundColor: '#1E3A8A',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#BFDBFE',
  },
  filterContainer: {
    padding: 15,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 10,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  filterButtonActive: {
    backgroundColor: '#1E3A8A',
  },
  filterText: {
    color: '#374151',
    fontWeight: '500',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  statsContainer: {
    padding: 15,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginHorizontal: 5,
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 5,
  },
  statTitle: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  statSubtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 15,
  },
  performanceContainer: {
    padding: 15,
    backgroundColor: '#FFFFFF',
    marginVertical: 10,
  },
  performanceGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  performanceItem: {
    alignItems: 'center',
  },
  performanceValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  performanceLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 5,
  },
  chartContainer: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    padding: 20,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 15,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  chartLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  chartIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  chartText: {
    fontSize: 14,
    color: '#374151',
    textTransform: 'capitalize',
  },
  chartBarContainer: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chartBar: {
    height: 20,
    backgroundColor: '#1E3A8A',
    borderRadius: 10,
    minWidth: 20,
  },
  chartCount: {
    marginLeft: 10,
    fontSize: 12,
    fontWeight: 'bold',
    color: '#6B7280',
    minWidth: 25,
  },
  statusContainer: {
    backgroundColor: '#FFFFFF',
    margin: 15,
    padding: 20,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '50%',
    marginBottom: 10,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusText: {
    flex: 1,
    fontSize: 12,
    color: '#374151',
    textTransform: 'capitalize',
  },
  statusCount: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  actionsContainer: {
    padding: 15,
    backgroundColor: '#FFFFFF',
    margin: 15,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  actionButton: {
    padding: 15,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  actionButtonText: {
    fontSize: 16,
    color: '#1E3A8A',
    fontWeight: '500',
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});