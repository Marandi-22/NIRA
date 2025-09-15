import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  ActivityIndicator,
  Alert
} from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { FirebaseService, Issue, IssueStatus, IssueCategory } from '@/services/firebase';

export default function MyIssues() {
  const { user } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<IssueStatus | 'all'>('all');

  useEffect(() => {
    if (user) {
      loadUserIssues();
    }
  }, [user, selectedStatus]);

  const loadUserIssues = async () => {
    if (!user) return;

    try {
      const userIssues = await FirebaseService.getIssuesByUser(user.uid);

      // Filter by status if selected
      const filteredIssues = selectedStatus === 'all'
        ? userIssues
        : userIssues.filter(issue => issue.status === selectedStatus);

      setIssues(filteredIssues);
    } catch (error) {
      console.error('Error loading user issues:', error);
      Alert.alert('Error', 'Failed to load your issues');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadUserIssues();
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

  const formatDate = (timestamp: any): string => {
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const getTimeSinceReported = (timestamp: any): string => {
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays}d ago`;
    }
  };

  const renderIssueItem = ({ item }: { item: Issue }) => (
    <TouchableOpacity style={styles.issueCard}>
      <View style={styles.issueHeader}>
        <View style={styles.categoryContainer}>
          <Text style={styles.categoryIcon}>{getCategoryIcon(item.category)}</Text>
          <Text style={styles.categoryText}>{item.category.replace('_', ' ')}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status.replace('_', ' ')}</Text>
        </View>
      </View>

      <Text style={styles.issueTitle}>{item.title}</Text>
      <Text style={styles.issueDescription} numberOfLines={2}>
        {item.description}
      </Text>

      <View style={styles.locationContainer}>
        <Text style={styles.locationIcon}>📍</Text>
        <Text style={styles.locationText}>{item.location.address}</Text>
      </View>

      {item.photos && item.photos.length > 0 && (
        <View style={styles.photoContainer}>
          {item.photos.slice(0, 3).map((photo, index) => (
            <Image key={index} source={{ uri: photo }} style={styles.thumbnail} />
          ))}
          {item.photos.length > 3 && (
            <View style={styles.morePhotos}>
              <Text style={styles.morePhotosText}>+{item.photos.length - 3}</Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.issueFooter}>
        <Text style={styles.issueId}>#{item.id?.slice(-6)}</Text>
        <Text style={styles.issueDate}>{getTimeSinceReported(item.reportedAt)}</Text>
        <Text style={styles.upvotes}>👍 {item.upvotes || 0}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderStatusFilter = () => (
    <View style={styles.filterContainer}>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={[
          { key: 'all', label: 'All' },
          { key: IssueStatus.REPORTED, label: 'Reported' },
          { key: IssueStatus.IN_PROGRESS, label: 'In Progress' },
          { key: IssueStatus.COMPLETED, label: 'Completed' },
          { key: IssueStatus.REJECTED, label: 'Rejected' }
        ]}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.filterButton,
              selectedStatus === item.key && styles.filterButtonActive
            ]}
            onPress={() => setSelectedStatus(item.key as IssueStatus | 'all')}
          >
            <Text style={[
              styles.filterText,
              selectedStatus === item.key && styles.filterTextActive
            ]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );

  const renderStats = () => {
    const totalIssues = issues.length;
    const completedIssues = issues.filter(issue => issue.status === IssueStatus.COMPLETED).length;
    const activeIssues = issues.filter(issue =>
      ![IssueStatus.COMPLETED, IssueStatus.REJECTED].includes(issue.status)
    ).length;

    return (
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{totalIssues}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{activeIssues}</Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{completedIssues}</Text>
          <Text style={styles.statLabel}>Resolved</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            {totalIssues > 0 ? Math.round((completedIssues / totalIssues) * 100) : 0}%
          </Text>
          <Text style={styles.statLabel}>Success Rate</Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.loadingText}>Loading your issues...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Issues</Text>
        <Text style={styles.subtitle}>Track your civic contributions</Text>
      </View>

      {renderStats()}
      {renderStatusFilter()}

      <FlatList
        data={issues}
        keyExtractor={(item) => item.id || Math.random().toString()}
        renderItem={renderIssueItem}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📝</Text>
            <Text style={styles.emptyTitle}>No Issues Found</Text>
            <Text style={styles.emptyText}>
              {selectedStatus === 'all'
                ? "You haven't reported any issues yet. Start by reporting a civic issue in your area!"
                : `No issues with status "${selectedStatus.replace('_', ' ')}"`
              }
            </Text>
          </View>
        }
      />
    </View>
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
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingVertical: 20,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  filterContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 5,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  filterButtonActive: {
    backgroundColor: '#1E3A8A',
  },
  filterText: {
    color: '#374151',
    fontWeight: '500',
    fontSize: 14,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    padding: 15,
  },
  issueCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  issueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  categoryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryIcon: {
    fontSize: 16,
    marginRight: 5,
  },
  categoryText: {
    fontSize: 14,
    color: '#6B7280',
    textTransform: 'capitalize',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  issueTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  issueDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 10,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  locationIcon: {
    fontSize: 14,
    marginRight: 5,
  },
  locationText: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  photoContainer: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  thumbnail: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 8,
  },
  morePhotos: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  morePhotosText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  issueFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  issueId: {
    fontSize: 12,
    color: '#9CA3AF',
    fontFamily: 'monospace',
  },
  issueDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  upvotes: {
    fontSize: 12,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 40,
  },
});