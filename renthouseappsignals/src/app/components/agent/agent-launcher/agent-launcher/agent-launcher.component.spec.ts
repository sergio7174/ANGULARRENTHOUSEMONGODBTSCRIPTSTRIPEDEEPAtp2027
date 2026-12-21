import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AgentLauncherComponent } from './agent-launcher.component';

describe('AgentLauncherComponent', () => {
  let component: AgentLauncherComponent;
  let fixture: ComponentFixture<AgentLauncherComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgentLauncherComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AgentLauncherComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
