'use client';

import { Store } from '@/lib/supabase/types';
import { StoreSummary } from './StoreSummary';
import { EquipmentList } from './EquipmentList';
import { lazy, Suspense, useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp, Package, Wrench, Calendar, ArrowUp, Menu } from 'lucide-react';

// Lazy load heavy components for better performance
const LazyMaintenanceHistory = lazy(() => import('./MaintenanceHistory').then(module => ({ default: module.MaintenanceHistory })));
const LazyScheduleList = lazy(() => import('./ScheduleList').then(module => ({ default: module.ScheduleList })));

interface StoreContentProps {
  store: Store & { equipment_count: number };
}

interface SectionProps {
  id: string;
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  defaultExpanded?: boolean;
  animationDelay?: string;
}

function CollapsibleSection({ id, title, icon, children, defaultExpanded = true, animationDelay = '0s' }: SectionProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [contentHeight, setContentHeight] = useState<number | undefined>(undefined);
  const contentRef = useCallback((node: HTMLDivElement | null) => {
    if (node) {
      setContentHeight(node.scrollHeight);
    }
  }, [children]);

  return (
    <div 
      className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden animate-slide-up gpu-accelerated hover-lift"
      style={{ animationDelay }}
    >
      <Button
        variant="ghost"
        className="w-full p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 focus-ring"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
        aria-controls={`section-content-${id}`}
        aria-label={`${isExpanded ? 'Recolher' : 'Expandir'} seção ${title}`}
      >
        <div className="flex items-center gap-3">
          <div className="transition-transform duration-200 hover:scale-110">
            {icon}
          </div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
        </div>
        <div className={`transition-transform duration-300 ${isExpanded ? 'rotate-180' : 'rotate-0'}`}>
          <ChevronDown className="h-5 w-5 text-gray-500 dark:text-gray-400" />
        </div>
      </Button>
      
      <div 
        id={`section-content-${id}`}
        className="transition-all duration-500 ease-in-out overflow-hidden"
        style={{
          maxHeight: isExpanded ? `${contentHeight}px` : '0px',
          opacity: isExpanded ? 1 : 0,
        }}
      >
        <div 
          ref={contentRef}
          className="border-t border-gray-100 dark:border-gray-700"
        >
          <div className={`transition-transform duration-300 ${isExpanded ? 'translate-y-0' : '-translate-y-4'}`}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow-sm border p-responsive">
      <div className="animate-pulse space-y-4">
        <div className="h-6 bg-gray-200 rounded w-1/3"></div>
        <div className="space-y-3">
          <div className="h-4 bg-gray-200 rounded"></div>
          <div className="h-4 bg-gray-200 rounded w-5/6"></div>
          <div className="h-4 bg-gray-200 rounded w-4/6"></div>
        </div>
      </div>
    </div>
  );
}

export function StoreContent({ store }: StoreContentProps) {
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [activeSection, setActiveSection] = useState('summary');
  const [showQuickNav, setShowQuickNav] = useState(false);

  // Handle scroll events for scroll-to-top button and active section tracking
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 300);
      
      // Track active section for navigation
      const sections = ['summary', 'equipment', 'maintenance', 'schedule'];
      const scrollPosition = window.scrollY + 100;
      
      for (const section of sections) {
        const element = document.getElementById(`section-${section}`);
        if (element) {
          const { offsetTop, offsetHeight } = element;
          if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const element = document.getElementById(`section-${sectionId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setShowQuickNav(false);
    }
  }, []);

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      {/* Store Summary - Always visible */}
      <div id="section-summary" className="animate-slide-up">
        <StoreSummary store={store} />
      </div>

      {/* Navigation Sections */}
      <div className="space-y-4">
        {/* Equipment Section */}
        <div id="section-equipment">
          <CollapsibleSection
            id="equipment"
            title="Equipamentos"
            icon={<Package className="h-5 w-5 text-blue-600" />}
            defaultExpanded={true}
            animationDelay="0.1s"
          >
            <div className="p-responsive">
              <EquipmentList storeId={store.id} />
            </div>
          </CollapsibleSection>
        </div>

        {/* Maintenance History Section */}
        <div id="section-maintenance">
          <CollapsibleSection
            id="maintenance"
            title="Histórico de Manutenções"
            icon={<Wrench className="h-5 w-5 text-green-600" />}
            defaultExpanded={false}
            animationDelay="0.2s"
          >
            <Suspense fallback={<LoadingSkeleton />}>
              <div className="p-responsive">
                <LazyMaintenanceHistory storeId={store.id} />
              </div>
            </Suspense>
          </CollapsibleSection>
        </div>

        {/* Schedule Section */}
        <div id="section-schedule">
          <CollapsibleSection
            id="schedule"
            title="Agendamentos Futuros"
            icon={<Calendar className="h-5 w-5 text-orange-600" />}
            defaultExpanded={false}
            animationDelay="0.3s"
          >
            <Suspense fallback={<LoadingSkeleton />}>
              <div className="p-responsive">
                <LazyScheduleList storeId={store.id} />
              </div>
            </Suspense>
          </CollapsibleSection>
        </div>
      </div>

      {/* Enhanced Quick Actions Footer */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 rounded-lg p-6 border border-blue-100 dark:border-blue-800 animate-slide-up" style={{ animationDelay: '0.4s' }}>
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
            Ações Rápidas
          </h3>
          <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
            Acesse rapidamente as funcionalidades mais utilizadas
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button 
              variant="outline" 
              size="sm"
              className="transition-all duration-200 hover:scale-105 hover-lift"
              onClick={() => scrollToSection('equipment')}
            >
              <Package className="h-4 w-4 mr-2" />
              Ver Equipamentos
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              className="transition-all duration-200 hover:scale-105 hover-lift"
              onClick={() => scrollToSection('maintenance')}
            >
              <Wrench className="h-4 w-4 mr-2" />
              Histórico
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              className="transition-all duration-200 hover:scale-105 hover-lift"
              onClick={() => scrollToSection('schedule')}
            >
              <Calendar className="h-4 w-4 mr-2" />
              Agendamentos
            </Button>
          </div>
        </div>
      </div>

      {/* Floating Action Buttons */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
        {/* Quick Navigation Menu */}
        <div className={`transition-all duration-300 ${showQuickNav ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}`}>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-2 space-y-1">
            {[
              { id: 'summary', label: 'Resumo', icon: Package },
              { id: 'equipment', label: 'Equipamentos', icon: Package },
              { id: 'maintenance', label: 'Manutenções', icon: Wrench },
              { id: 'schedule', label: 'Agendamentos', icon: Calendar },
            ].map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                variant={activeSection === id ? 'default' : 'ghost'}
                size="sm"
                className="w-full justify-start text-xs"
                onClick={() => scrollToSection(id)}
              >
                <Icon className="h-3 w-3 mr-2" />
                {label}
              </Button>
            ))}
          </div>
        </div>

        {/* Quick Navigation Toggle */}
        <Button
          size="sm"
          className="rounded-full w-12 h-12 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-110"
          onClick={() => setShowQuickNav(!showQuickNav)}
          aria-label="Menu de navegação rápida"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Scroll to Top Button */}
        <Button
          size="sm"
          variant="secondary"
          className={`rounded-full w-12 h-12 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110 ${
            showScrollTop ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
          }`}
          onClick={scrollToTop}
          aria-label="Voltar ao topo"
        >
          <ArrowUp className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}