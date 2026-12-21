import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ToptenantmenuComponent } from './toptenantmenu.component';

describe('ToptenantmenuComponent', () => {
  let component: ToptenantmenuComponent;
  let fixture: ComponentFixture<ToptenantmenuComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToptenantmenuComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ToptenantmenuComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
