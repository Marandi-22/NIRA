import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Share
} from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { FirebaseService, User } from '@/services/firebase';

export default function Profile() {
  const { user, signOut } = useAuth();
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadUserProfile();
    }
  }, [user]);

  const loadUserProfile = async () => {
    if (!user?.email) return;

    try {
      const profile = await FirebaseService.getUserByEmail(user.email);
      setUserProfile(profile);
    } catch (error) {
      console.error('Error loading user profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
            } catch (error) {
              console.error('Error signing out:', error);
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            }
          }
        }
      ]
    );
  };

  const shareApp = async () => {
    try {
      await Share.share({
        message: 'Check out NIRA - Your National Information Resource Assistant! Report civic issues and track their resolution. Download now!',
        title: 'NIRA App'
      });
    } catch (error) {
      console.error('Error sharing app:', error);
    }
  };

  const getCivicLevel = (score: number): { level: string; color: string; nextLevel: number } => {
    if (score >= 1000) return { level: 'Civic Champion', color: '#DC2626', nextLevel: 0 };
    if (score >= 500) return { level: 'Community Leader', color: '#7C3AED', nextLevel: 1000 };
    if (score >= 200) return { level: 'Active Citizen', color: '#059669', nextLevel: 500 };
    if (score >= 50) return { level: 'Civic Contributor', color: '#0891B2', nextLevel: 200 };
    return { level: 'New Reporter', color: '#6B7280', nextLevel: 50 };
  };

  const renderStatCard = (title: string, value: string | number, subtitle?: string) => (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statTitle}>{title}</Text>
      {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
    </View>
  );

  const renderBadges = () => {
    const badges = [
      { name: 'First Report', icon: '🏆', description: 'Reported your first issue' },
      { name: 'Verified Citizen', icon: '✅', description: 'Verified your account' },
      { name: 'Photo Expert', icon: '📸', description: 'Uploaded high-quality photos' },
      { name: 'Community Helper', icon: '🤝', description: 'Helped verify other issues' },
    ];

    return (
      <View style={styles.badgesContainer}>
        <Text style={styles.sectionTitle}>Achievements</Text>
        <View style={styles.badgesGrid}>
          {badges.map((badge, index) => (
            <View key={index} style={styles.badgeItem}>
              <Text style={styles.badgeIcon}>{badge.icon}</Text>
              <Text style={styles.badgeName}>{badge.name}</Text>
              <Text style={styles.badgeDescription}>{badge.description}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  const civicInfo = getCivicLevel(userProfile?.civicScore || 0);

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.profileInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(userProfile?.name || user?.email || 'U').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{userProfile?.name || 'User'}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
            <View style={styles.levelContainer}>
              <View style={[styles.levelBadge, { backgroundColor: civicInfo.color }]}>
                <Text style={styles.levelText}>{civicInfo.level}</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Civic Score Section */}
      <View style={styles.scoreContainer}>
        <Text style={styles.sectionTitle}>Civic Score</Text>
        <View style={styles.scoreCard}>
          <Text style={styles.scoreValue}>{userProfile?.civicScore || 0}</Text>
          <Text style={styles.scoreLabel}>Total Points</Text>
          {civicInfo.nextLevel > 0 && (
            <View style={styles.progressContainer}>
              <Text style={styles.progressText}>
                {civicInfo.nextLevel - (userProfile?.civicScore || 0)} points to {civicInfo.level === 'New Reporter' ? 'Civic Contributor' : 'next level'}
              </Text>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(((userProfile?.civicScore || 0) / civicInfo.nextLevel) * 100, 100)}%`,
                      backgroundColor: civicInfo.color
                    }
                  ]}
                />
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Stats Section */}
      <View style={styles.statsContainer}>
        <Text style={styles.sectionTitle}>Your Impact</Text>
        <View style={styles.statsGrid}>
          {renderStatCard('Issues Reported', userProfile?.issuesReported || 0, 'Total reports')}
          {renderStatCard('Issues Verified', userProfile?.issuesVerified || 0, 'Community help')}
        </View>
        <View style={styles.statsGrid}>
          {renderStatCard('Ward', userProfile?.ward || 'Not set', 'Your area')}
          {renderStatCard('Member Since',
            userProfile?.joinedAt ?
              userProfile.joinedAt.toDate().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) :
              'Recently',
            'Join date'
          )}
        </View>
      </View>

      {/* Badges */}
      {renderBadges()}

      {/* Point Breakdown */}
      <View style={styles.pointsContainer}>
        <Text style={styles.sectionTitle}>Point Breakdown</Text>
        <View style={styles.pointItem}>
          <Text style={styles.pointAction}>Report Issue</Text>
          <Text style={styles.pointValue}>+10 pts</Text>
        </View>
        <View style={styles.pointItem}>
          <Text style={styles.pointAction}>Verify Issue</Text>
          <Text style={styles.pointValue}>+5 pts</Text>
        </View>
        <View style={styles.pointItem}>
          <Text style={styles.pointAction}>Issue Resolved</Text>
          <Text style={styles.pointValue}>+20 pts</Text>
        </View>
        <View style={styles.pointItem}>
          <Text style={styles.pointAction}>High Quality Photo</Text>
          <Text style={styles.pointValue}>+5 pts</Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity style={styles.actionButton} onPress={shareApp}>
          <Text style={styles.actionButtonText}>📤 Share NIRA</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton}>
          <Text style={styles.actionButtonText}>📊 Download My Data</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton}>
          <Text style={styles.actionButtonText}>🔔 Notification Settings</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton}>
          <Text style={styles.actionButtonText}>❓ Help & Support</Text>
        </TouchableOpacity>
      </View>

      {/* Sign Out */}
      <View style={styles.signOutContainer}>
        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>NIRA v1.0.0</Text>
        <Text style={styles.footerText}>Your National Information Resource Assistant</Text>
        <Text style={styles.footerText}>Made with ❤️ for better governance</Text>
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
    backgroundColor: '#1E3A8A',
    padding: 20,
    paddingBottom: 30,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 16,
    color: '#BFDBFE',
    marginBottom: 10,
  },
  levelContainer: {
    flexDirection: 'row',
  },
  levelBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  levelText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 15,
  },
  scoreContainer: {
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
  scoreCard: {
    alignItems: 'center',
  },
  scoreValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  scoreLabel: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 15,
  },
  progressContainer: {
    width: '100%',
    alignItems: 'center',
  },
  progressText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 10,
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  statsContainer: {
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
  statsGrid: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: 15,
    marginHorizontal: 5,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  statTitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 5,
  },
  statSubtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  badgesContainer: {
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
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  badgeItem: {
    width: '48%',
    margin: '1%',
    padding: 15,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    alignItems: 'center',
  },
  badgeIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  badgeName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 4,
  },
  badgeDescription: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  pointsContainer: {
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
  pointItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  pointAction: {
    fontSize: 16,
    color: '#374151',
  },
  pointValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10B981',
  },
  actionsContainer: {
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
  signOutContainer: {
    margin: 15,
  },
  signOutButton: {
    padding: 15,
    backgroundColor: '#DC2626',
    borderRadius: 8,
    alignItems: 'center',
  },
  signOutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: 5,
  },
});