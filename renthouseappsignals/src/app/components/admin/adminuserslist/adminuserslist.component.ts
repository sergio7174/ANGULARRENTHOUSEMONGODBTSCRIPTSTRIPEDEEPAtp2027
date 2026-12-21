import { Component, OnInit, signal, computed, inject, DestroyRef, effect, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UserService } from '../../../services/user/user.service';
import { environment } from '../../../shared/environment/environments';
import { User } from '../../../shared/interfaces/auth/auth';
@Component({
  selector: 'app-adminuserslist',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  providers: [ToastrService, UserService],
  templateUrl: './adminuserslist.component.html',
  styleUrl: './adminuserslist.component.css'
})
export class AdminuserslistComponent implements OnInit {
  // Reactive Signal State Managers
  users = signal<User[]>([]);
  isLoading = signal<boolean>(true);
  baseUrl = environment.endpointI;

  // Search Filtering Control Hooks
  searchQuery = signal<string>(''); // Dynamic input covering both IDE and Email strings
  filterRole = signal<string>('all');

  // Hard Presentation Limits Capped strictly at 15 items per window view
  currentPage = signal<number>(1);
  readonly itemsPerPage = 15;

  private readonly destroyRef = inject(DestroyRef);
  private readonly toast = inject(ToastrService);
  private readonly userService = inject(UserService);
  private readonly cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      this.fetchUsersCollectionLog();
    }
  }

  /**
   * Queries the database collection feed pipeline from MongoDB cluster
   */
  public fetchUsersCollectionLog(): void {
    this.isLoading.set(true);
    this.userService.getallusers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.users.set(data || []);
          this.isLoading.set(false);
          //alert("Im at adminuserslist.component - line 101 - this.users.length: " + this.users()[0].fullName);
        },
        error: () => {
          this.toast.error('Pipeline failure reading documents from the database system context.');
          this.isLoading.set(false);
        }
      });
  }

// Debug effect to observe reactive updates
  private readonly _debug = effect(() => {
    const rawList = this.users();
    const query = this.searchQuery()
    const roleConstraint = this.filterRole()


    const total = this.users().length;
    const filtered = this.filteredUsers().length;
    const paginated = this.paginatedUsers().length;
    // eslint-disable-next-line no-console
    console.log('[adminuserslist] searchQuery=', query, 'filterRole=', roleConstraint, 'total=', total, 'filtered=', filtered, 'paginated=', paginated);
    // Ensure the view updates when signals change
    try {
      this.cdr.markForCheck();
    } catch (e) {
      // ignore if not applicable
    }
  });



  /**
   * Pure Reactive Transformation Pipeline analyzing Search Conditions
   */
  filteredUsers = computed<User[]>(() => {
    const rawList = this.users();
    const query = this.searchQuery().trim().toLowerCase();
    const roleConstraint = this.filterRole().toLowerCase();

    return rawList.filter(user => {
      const matchText = !query || 
                        (user.ide && user.ide.toLowerCase().includes(query)) ||
                        (user.email && user.email.toLowerCase().includes(query)) ||
                        (user.fullName && user.fullName.toLowerCase().includes(query));
      
      const matchRole = roleConstraint === 'all' || 
                        (user.role && user.role.toLowerCase() === roleConstraint);

      return matchText && matchRole;
    });
  });

  /**
   * Extracts and sections data matrices down into the 15-item hard limit frame
   */
  paginatedUsers = computed<User[]>(() => {
    const startIndex = (this.currentPage() - 1) * this.itemsPerPage;
    return this.filteredUsers().slice(startIndex, startIndex + this.itemsPerPage);
  });

  /**
   * Evaluates aggregate count pages boundaries
   */
  totalPages = computed<number>(() => {
    return Math.ceil(this.filteredUsers().length / this.itemsPerPage) || 1;
  });

  /**
   * Destroys a specified target document instance by its MongoDB ObjectId
   */
  public deleteUserRecord(userId: string, targetName: string): void {
    if (confirm(`Are you absolutely sure you want to permanently purge user document record [ ${targetName} ] from MongoDB?`)) {
      // Optimistic layout modification trigger
      const previousState = this.users();
      this.users.update(current => current.filter(u => u._id !== userId));

      this.userService.deleteUser(userId)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.toast.success('Document entity cleanly removed from live collection indexes.');
            // Readjust page boundary markers dynamically if row elements drain completely
            if (this.paginatedUsers().length === 0 && this.currentPage() > 1) {
              this.currentPage.update(p => p - 1);
            }
          },
          error: (err:any) => {
            this.toast.error(err?.error?.message || 'Database transactional rollback error.');
            this.users.set(previousState); // Transaction failed, roll back client view metrics
          }
        });
    }
  }

  /**
   * Modifies the reactive page index state metrics boundary
   */
  public changePage(targetPage: number): void {
    if (targetPage >= 1 && targetPage <= this.totalPages()) {
      this.currentPage.set(targetPage);
    }
  }

  // Reactive side-effect pipeline protecting view refresh triggers automatically
  private readonly _viewGuard = effect(() => {
    this.searchQuery(); this.filterRole();
    try { this.cdr.markForCheck(); } catch {}
  });
}
